-- =============================================================================
-- Harden public.get_or_create_instrument().
--
-- The function stays: contract recognition (options -> OCC symbol, futures ->
-- point value) needs it, and nothing else may write to the shared instruments
-- table. But it runs with owner rights and writes rows EVERY user then reads
-- and prices trades with, so it must not trust its arguments:
--
--   * A user could create "AAPL" as a stock with a multiplier of 1000 (or set
--     a wrong underlying) and every other user's P&L would silently use it.
--     Multipliers now come only from the database (asset class default, option
--     = 100, futures_specs). A caller-supplied multiplier is accepted ONLY for
--     a futures root we have no spec for, within sane bounds.
--     An unknown futures root without a multiplier is now refused instead of
--     being priced at 1.
--   * The underlying symbol can only be supplied for options (it is part of
--     the OCC symbol); everywhere else it is derived from the symbol.
--   * Asset class must exist and be active; symbol, option fields, currency and
--     exchange are length- and character-checked so the table can't be padded
--     with junk or oversized text.
--
-- Signature, search_path (''), SECURITY DEFINER and grants are unchanged:
-- signed-in users only, never anon. The function reads only instruments,
-- futures_specs and asset_classes, so it cannot reach any user's trades,
-- files or storage.
-- =============================================================================

create or replace function public.get_or_create_instrument(
  p_asset_class       text,
  p_symbol            text,
  p_underlying_symbol text    default null,
  p_option_type       text    default null,
  p_strike            numeric default null,
  p_expiration_date   date    default null,
  p_multiplier        numeric default null,
  p_quote_currency    text    default 'USD',
  p_exchange          text    default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_symbol      text := upper(btrim(p_symbol));
  v_underlying  text;
  v_option_type text := lower(btrim(p_option_type));
  v_strike      numeric := p_strike;
  v_expiration  date := p_expiration_date;
  v_currency    text := upper(btrim(coalesce(p_quote_currency, 'USD')));
  v_exchange    text := nullif(btrim(p_exchange), '');
  v_occ         text[];
  v_multiplier  numeric;
  v_id          uuid;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  if p_asset_class is null
     or not exists (select 1 from public.asset_classes ac where ac.id = p_asset_class and ac.is_active) then
    raise exception 'Unknown market' using errcode = '22023';
  end if;

  if v_symbol is null or v_symbol = '' then
    raise exception 'Symbol is required' using errcode = '22023';
  end if;
  if char_length(v_symbol) > 40 or v_symbol !~ '^[A-Z0-9][A-Z0-9 ./_-]*$' then
    raise exception 'Symbol has unsupported characters or is too long' using errcode = '22023';
  end if;
  if v_currency !~ '^[A-Z]{3}$' then
    raise exception 'Currency must be a 3-letter code' using errcode = '22023';
  end if;
  if v_exchange is not null and v_exchange !~ '^[A-Za-z0-9 ._-]{1,20}$' then
    raise exception 'Exchange has unsupported characters or is too long' using errcode = '22023';
  end if;

  -- Options: fill missing fields from an OCC symbol, then always store the
  -- canonical OCC symbol so "AAPL 261218C150" style variants can't duplicate.
  -- (The underlying may only be supplied for options.)
  if p_asset_class = 'option' then
    v_underlying := upper(nullif(btrim(p_underlying_symbol), ''));
    if v_underlying is not null and v_underlying !~ '^[A-Z0-9.]{1,6}$' then
      raise exception 'Underlying symbol is invalid' using errcode = '22023';
    end if;
    if v_option_type is not null and v_option_type not in ('call', 'put') then
      raise exception 'Option type must be call or put' using errcode = '22023';
    end if;

    v_occ := regexp_match(v_symbol, '^([A-Z0-9.]{1,6}) *([0-9]{6})([CP])([0-9]{8})$');
    if v_occ is not null then
      v_underlying  := coalesce(v_underlying, v_occ[1]);
      v_expiration  := coalesce(v_expiration, to_date(v_occ[2], 'YYMMDD'));
      v_option_type := coalesce(v_option_type, case v_occ[3] when 'C' then 'call' else 'put' end);
      v_strike      := coalesce(v_strike, v_occ[4]::numeric / 1000);
    else
      v_underlying  := coalesce(v_underlying, v_symbol);
    end if;
    if v_underlying is null or v_underlying !~ '^[A-Z0-9.]{1,6}$'
       or v_option_type is null or v_strike is null or v_expiration is null then
      raise exception 'Options need an underlying, type, strike and expiration (or an OCC symbol)'
        using errcode = '22023';
    end if;
    if v_strike <= 0 or v_strike >= 100000 then
      raise exception 'Strike is out of range' using errcode = '22023';
    end if;
    if v_expiration < date '2000-01-01' or v_expiration > current_date + interval '10 years' then
      raise exception 'Expiration is out of range' using errcode = '22023';
    end if;
    v_symbol := rpad(v_underlying, 6) || to_char(v_expiration, 'YYMMDD')
             || upper(left(v_option_type, 1)) || lpad(round(v_strike * 1000)::bigint::text, 8, '0');
  else
    -- Fields that only make sense for options are never stored for other markets.
    v_option_type := null;
    v_strike := null;
    v_expiration := null;
  end if;

  select id into v_id from public.instruments where asset_class = p_asset_class and symbol = v_symbol;
  if found then
    return v_id;
  end if;

  -- Underlying is always derived from the symbol, never taken from the caller
  -- (except for options, handled above).
  if p_asset_class <> 'option' then
    v_underlying := case p_asset_class
      -- ESZ6 / ESZ26 -> ES
      when 'future' then regexp_replace(v_symbol, '[FGHJKMNQUVXZ][0-9]{1,2}$', '')
      -- BTC-USD / BTC/USD -> BTC
      when 'crypto' then split_part(replace(v_symbol, '/', '-'), '-', 1)
      else v_symbol
    end;
  end if;

  -- The multiplier is authoritative data, not user input. The one exception is
  -- a futures root we have no spec for: the caller may supply it (bounded) so a
  -- user trading an unlisted contract isn't blocked.
  if p_asset_class = 'future' then
    select fs.multiplier into v_multiplier from public.futures_specs fs where fs.root_symbol = v_underlying;
    if v_multiplier is null then
      if p_multiplier is null then
        raise exception 'Unknown futures contract %: enter its point value (multiplier)', v_underlying
          using errcode = '22023';
      end if;
      if p_multiplier <= 0 or p_multiplier > 1000000 then
        raise exception 'Multiplier is out of range' using errcode = '22023';
      end if;
      v_multiplier := p_multiplier;
    end if;
  else
    select ac.default_multiplier into v_multiplier from public.asset_classes ac where ac.id = p_asset_class;
    v_multiplier := coalesce(v_multiplier, 1);
  end if;

  insert into public.instruments (
    asset_class, symbol, underlying_symbol, option_type, strike,
    expiration_date, multiplier, quote_currency, exchange
  ) values (
    p_asset_class, v_symbol, v_underlying, v_option_type, v_strike,
    v_expiration, v_multiplier, v_currency, v_exchange
  )
  on conflict (asset_class, symbol) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.instruments where asset_class = p_asset_class and symbol = v_symbol;
  end if;

  return v_id;
end;
$$;

comment on function public.get_or_create_instrument(text, text, text, text, numeric, date, numeric, text, text) is
  'Creates or finds a shared instrument. Multipliers come from the database; a caller-supplied one is only used for futures roots missing from futures_specs.';

-- Re-state the grants (create or replace keeps them, but be explicit).
revoke execute on function public.get_or_create_instrument(text, text, text, text, numeric, date, numeric, text, text) from public, anon;
grant  execute on function public.get_or_create_instrument(text, text, text, text, numeric, date, numeric, text, text) to authenticated;
