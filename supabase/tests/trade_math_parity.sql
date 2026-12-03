-- Checks that recalculate_trade() gives the same numbers as the browser preview
-- (web/src/lib/trade/trade-math.ts). Both read the same example trades.
--
-- Run against a scratch database, never production. Everything is rolled back.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
--     -v fixtures="$(cat web/src/lib/trade/fixtures/trade-math-cases.json)" \
--     -f supabase/tests/trade_math_parity.sql

begin;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'parity@example.com');

set local role authenticated;
do $$ begin perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000f1', true); end $$;

select set_config('parity.fixtures', :'fixtures', true) as _ \gset

do $$
declare
  c            jsonb;
  f            jsonb;
  i            integer := 0;
  v_instrument uuid;
  v_trade      uuid;
  v_t          public.trades%rowtype;
  e            jsonb;
begin
  for c in select * from jsonb_array_elements(current_setting('parity.fixtures')::jsonb) loop
    i := i + 1;
    -- A fresh instrument per case, with the case's multiplier, so cases cannot affect each other.
    v_instrument := public.get_or_create_instrument(
      'stock', 'PARITY' || i, null, null, null, null, (c->'input'->>'multiplier')::numeric);
    insert into public.trades (instrument_id, direction)
      values (v_instrument, (c->'input'->>'direction')::public.trade_direction) returning id into v_trade;
    for f in select * from jsonb_array_elements(c->'input'->'fills') loop
      insert into public.executions (trade_id, side, quantity, price, fees, executed_at)
        values (v_trade, (f->>'side')::public.execution_side, (f->>'quantity')::numeric,
                (f->>'price')::numeric, (f->>'fees')::numeric, (f->>'executedAt')::timestamp at time zone 'UTC');
    end loop;

    select * into v_t from public.trades where id = v_trade;
    e := c->'expected';
    assert e->>'gross' is null or v_t.gross_pnl = (e->>'gross')::numeric, 'gross: ' || (c->>'name');
    assert e->>'fees'  is null or v_t.fees      = (e->>'fees')::numeric,  'fees: '  || (c->>'name');
    assert e->>'net'   is null or v_t.net_pnl   = (e->>'net')::numeric,   'net: '   || (c->>'name');
    assert e->>'status' is null or v_t.status::text = e->>'status',       'status: ' || (c->>'name');
    assert e->>'quantity' is null or v_t.quantity = (e->>'quantity')::numeric, 'quantity: ' || (c->>'name');
    assert not jsonb_exists(e, 'avgEntry') or v_t.avg_entry_price is not distinct from (e->>'avgEntry')::numeric, 'entry: ' || (c->>'name');
    assert not jsonb_exists(e, 'avgExit') or v_t.avg_exit_price is not distinct from (e->>'avgExit')::numeric, 'exit: '  || (c->>'name');
  end loop;
  raise notice 'trade math parity: % cases ok', i;
end $$;

rollback;
