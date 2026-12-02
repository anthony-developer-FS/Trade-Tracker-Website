-- Free plan: at most 1 screenshot per trade (on top of 5 in total).
-- Confirmed by John (Dec 2026): "5 total screenshots, with only 1 per trade".
-- Enforced by the trigger and storage policy from 20261202000200.
update public.plans
   set limits = limits || '{"max_screenshots_per_trade": 1}'::jsonb
 where id = 'free';
