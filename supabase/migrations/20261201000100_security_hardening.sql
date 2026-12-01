-- =============================================================================
-- Security hardening found in the pre-production audit (see docs/security.md).
--
-- 1. Trigger functions are never meant to be called from the browser. Postgres
--    grants EXECUTE on new functions to everyone by default, so take it away.
--    (Triggers keep working: Postgres only checks this privilege when the
--    trigger is created, not each time it fires.)
-- 2. Strip privileges the app never uses from signed-in users. TRUNCATE in
--    particular ignores row level security. The Data API does not offer it,
--    but there is no reason to leave it granted.
-- =============================================================================

-- 1. Trigger functions
revoke execute on function public.handle_new_user()                from public, anon, authenticated;
revoke execute on function public.enforce_trade_list_limit()       from public, anon, authenticated;
revoke execute on function public.sync_trades_from_executions()    from public, anon, authenticated;
revoke execute on function public.trades_recalculate_on_change()   from public, anon, authenticated;
revoke execute on function public.trades_set_asset_class()         from public, anon, authenticated;
revoke execute on function public.set_updated_at()                 from public, anon, authenticated;

-- 2. Unused table privileges for anon and authenticated
do $$
declare
  t text;
begin
  foreach t in array array[
    'broker_accounts', 'setups', 'tags', 'trade_lists', 'trades', 'executions',
    'trade_list_items', 'trade_tags', 'journal_entries', 'trade_attachments',
    'imports', 'import_rows', 'import_templates',
    'profiles', 'subscriptions',
    'plans', 'asset_classes', 'brokers', 'futures_specs', 'instruments'
  ] loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
  end loop;
end;
$$;

revoke truncate, references, trigger on public.trade_log from anon, authenticated;

-- Reference tables stay unreadable to signed-out visitors except where a
-- policy says otherwise (plans, markets, brokers, futures specs).
revoke all on public.instruments from anon;
