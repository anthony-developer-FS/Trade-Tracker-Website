-- =============================================================================
-- Read-only security check. Paste into the Supabase SQL editor (Dashboard >
-- SQL Editor) and run. It changes nothing. Every query below should return
-- ZERO ROWS unless its comment says otherwise. Any row it returns is a problem.
-- =============================================================================

-- 1. Tables in "public" that have row level security switched OFF.
select c.relname as table_without_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity;

-- 2. Tables with RLS on but no policy at all (nobody, not even the owner, can use them).
--    Fine only if the table is meant to be locked down (e.g. subscriptions is read-only).
select c.relname as table_with_no_policy
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policies p on p.schemaname = n.nspname and p.tablename = c.relname
where n.nspname = 'public' and c.relkind in ('r', 'p') and c.relrowsecurity
group by c.relname
having count(p.policyname) = 0;

-- 3. Views that ignore row level security (must use security_invoker).
select c.relname as view_that_bypasses_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
  and not coalesce('security_invoker=true' = any (c.reloptions), false)
  and not coalesce('security_invoker=on'   = any (c.reloptions), false);

-- 4. Policies that let signed-in users see every row ("using (true)") on
--    tables holding user data. Reference tables (plans, brokers, markets,
--    futures specs, instruments) are allowed to appear here.
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
  and (qual = 'true' or with_check = 'true')
  and tablename not in ('plans', 'asset_classes', 'brokers', 'futures_specs', 'instruments');

-- 5. Anything the signed-out ("anon") role can touch. Expect ONLY the four
--    read-only reference tables: plans, asset_classes, brokers, futures_specs.
select table_name, string_agg(privilege_type, ', ' order by privilege_type) as anon_can
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon'
group by table_name
order by table_name;

-- 6. Functions the signed-out role can call. Expect none.
select p.proname as function_anon_can_call
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute');

-- 7. Functions that run with the owner's powers (security definer) and are
--    callable by signed-in users. Expect only get_or_create_instrument, which
--    checks auth.uid() itself.
select p.proname as definer_function_users_can_call
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and has_function_privilege('authenticated', p.oid, 'execute');

-- 8. Storage buckets that are public. Expect none (trade screenshots and
--    broker files are private).
select id as public_bucket from storage.buckets where public;

-- 9. Real-world check: pretend to be a signed-out visitor and read your data.
--    PASS = "permission denied for table trades" (visitors are blocked outright).
--    If it instead returns numbers, both must be 0. Safe: it only counts rows.
begin;
  set local role anon;
  select count(*) as trades_visible_to_visitors from public.trades;
rollback;
