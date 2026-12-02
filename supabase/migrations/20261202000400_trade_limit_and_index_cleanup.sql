-- =============================================================================
-- Trade cap enforced in the database, plus the unused-index cleanup.
--
-- plans.limits keys added (missing or null = unlimited):
--   max_trades   total trades a user may keep, across all accounts (free = 150)
-- Existing screenshot messages are reworded so the app can show them as is.
-- Error hints the front end can switch on:
--   trade_limit_reached, screenshot_limit_reached
--
-- Indexes dropped (John approved): executions_user_time_idx,
-- import_templates_broker_idx, trades_user_status_idx. Each was either covered
-- by another index or had no planned query.
-- =============================================================================

drop index if exists public.executions_user_time_idx;
drop index if exists public.import_templates_broker_idx;
drop index if exists public.trades_user_status_idx;

update public.plans
   set limits = limits || '{"max_trades": 150}'::jsonb
 where id = 'free';

-- -----------------------------------------------------------------------------
-- Trade cap
-- -----------------------------------------------------------------------------
create or replace function public.enforce_trade_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
begin
  v_limit := public.plan_limit(new.user_id, 'max_trades');
  if v_limit is null then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('trades:' || new.user_id::text, 0));

  if (select count(*) from public.trades t where t.user_id = new.user_id) >= v_limit then
    raise exception 'Your plan allows up to % trades. Upgrade to add more.', v_limit
      using errcode = 'P0001', hint = 'trade_limit_reached';
  end if;

  return new;
end;
$$;

revoke execute on function public.enforce_trade_limit() from public, anon, authenticated;

create trigger trades_enforce_limit
  before insert on public.trades
  for each row execute function public.enforce_trade_limit();

-- -----------------------------------------------------------------------------
-- Screenshot error messages, reworded for display.
-- -----------------------------------------------------------------------------
create or replace function public.enforce_attachment_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('attachments:' || new.user_id::text, 0));

  v_limit := public.plan_limit(new.user_id, 'max_screenshots_total');
  if v_limit is not null
     and (select count(*) from public.trade_attachments a where a.user_id = new.user_id) >= v_limit then
    raise exception 'Your plan allows % screenshots in total. Delete one or upgrade to add more.', v_limit
      using errcode = 'P0001', hint = 'screenshot_limit_reached';
  end if;

  v_limit := public.plan_limit(new.user_id, 'max_screenshots_per_trade');
  if v_limit is not null
     and (select count(*) from public.trade_attachments a where a.trade_id = new.trade_id) >= v_limit then
    raise exception 'Your plan allows % screenshot per trade.', v_limit
      using errcode = 'P0001', hint = 'screenshot_limit_reached';
  end if;

  return new;
end;
$$;
