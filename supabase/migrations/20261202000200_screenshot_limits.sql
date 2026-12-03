-- =============================================================================
-- Screenshot limits per plan, enforced in the database.
--
-- plans.limits gets two optional keys (missing or null = unlimited):
--   max_screenshots_total      screenshots a user may keep across ALL trades
--   max_screenshots_per_trade  screenshots on any single trade
--
-- The free plan is set to max_screenshots_total = 5. READING USED: "cap them at
-- 5 each" means 5 per free USER in total (this is what bounds storage cost: 5
-- per trade could reach 750 screenshots on 150 free trades). To switch to 5 per
-- trade instead, run:
--   update public.plans set limits = (limits - 'max_screenshots_total')
--     || '{"max_screenshots_per_trade": 5}' where id = 'free';
-- No code change needed.
--
-- Two layers, because uploading a file and saving its trade_attachments row are
-- separate requests:
--   1. trigger on trade_attachments: refuses the row over the limit.
--   2. restrictive storage policy: refuses the FILE upload over the limit, so a
--      client can't skip the row and fill the bucket anyway.
-- =============================================================================

create index trade_attachments_user_idx on public.trade_attachments (user_id);

update public.plans
   set limits = limits || '{"max_screenshots_total": 5}'::jsonb
 where id = 'free';

-- -----------------------------------------------------------------------------
-- 1. Row limit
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
    raise exception 'Your plan allows up to % screenshots in total.', v_limit
      using errcode = 'P0001', hint = 'screenshot_limit_reached';
  end if;

  v_limit := public.plan_limit(new.user_id, 'max_screenshots_per_trade');
  if v_limit is not null
     and (select count(*) from public.trade_attachments a where a.trade_id = new.trade_id) >= v_limit then
    raise exception 'Your plan allows up to % screenshots per trade.', v_limit
      using errcode = 'P0001', hint = 'screenshot_limit_reached';
  end if;

  return new;
end;
$$;

revoke execute on function public.enforce_attachment_limit() from public, anon, authenticated;

create trigger trade_attachments_enforce_limit
  before insert on public.trade_attachments
  for each row execute function public.enforce_attachment_limit();

-- -----------------------------------------------------------------------------
-- 2. File limit (storage). The helper lives in a schema the API does not
--    expose, so it is not callable as /rest/v1/rpc/...
-- -----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.can_store_screenshot(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_total integer;
  v_trade integer;
  v_parts text[] := storage.foldername(p_name);
begin
  if v_uid is null then
    return false;
  end if;

  v_total := public.plan_limit(v_uid, 'max_screenshots_total');
  if v_total is not null
     and (select count(*) from storage.objects o
          where o.bucket_id = 'trade-attachments' and (storage.foldername(o.name))[1] = v_uid::text) >= v_total then
    return false;
  end if;

  -- Files are saved as <user id>/<trade id>/<file>.
  v_trade := public.plan_limit(v_uid, 'max_screenshots_per_trade');
  if v_trade is not null and array_length(v_parts, 1) >= 2
     and (select count(*) from storage.objects o
          where o.bucket_id = 'trade-attachments'
            and (storage.foldername(o.name))[1] = v_uid::text
            and (storage.foldername(o.name))[2] = v_parts[2]) >= v_trade then
    return false;
  end if;

  return true;
end;
$$;

revoke execute on function private.can_store_screenshot(text) from public, anon;
grant  execute on function private.can_store_screenshot(text) to authenticated;

create policy "Screenshot uploads respect the plan limit"
  on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'trade-attachments' or private.can_store_screenshot(name));
