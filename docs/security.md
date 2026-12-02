# Security: Supabase keys, row level security and Auth settings

TradeLab is a static site, so the browser talks to Supabase directly. That is safe **only** because
of row level security (RLS) in the database. This page is the checklist to run before real customers
use a Supabase project.

## Which keys may be public

| Key | In the repo? | Why |
| --- | --- | --- |
| Project URL | Yes | Visible in every network request anyway. |
| `anon` / publishable key | **Yes**, in `assets/js/config.js` | Designed to be public. It can only do what RLS allows. |
| `service_role` / `sb_secret_...` key | **Never** | Bypasses RLS: whoever has it owns the whole database. |
| Database password / connection string | **Never** | Same. |
| Access tokens (`sbp_...`) | **Never** | Control the Supabase account. |

The app refuses to start if `config.js` contains a service role or secret key. If one is ever
committed, treat it as leaked: rotate it in Supabase (Project Settings > API) first, then remove it.
Deleting the commit is not enough, because git history and forks keep it.

Audit result (Dec 2026): no service role key, secret key, database password or real anon key exists
anywhere in the repo or its git history. `config.js` currently holds placeholders only.

## What the repo already enforces

- RLS is on for every table in `public`, including the reference tables.
- Every user-owned table allows select, insert, update and delete only where
  `user_id = auth.uid()`. Updates also check the new row (`with check`), so rows cannot be handed to
  another user.
- Related rows use composite foreign keys `(id, user_id)`, so a trade cannot point at someone else's
  setup, tag, list or broker account.
- Calculated trade columns, plans and subscriptions cannot be written from the browser.
- `trade_log` is a view with `security_invoker = true`, so it follows the same RLS.
- Signed-out visitors can only read plans, markets, brokers and futures specs.
- Storage buckets are private and limited to each user's own `<user id>/` folder.
- Functions that run with elevated rights (`security definer`) have a fixed `search_path`; internal
  ones cannot be called from the browser. `get_or_create_instrument` is the one callable exception
  and checks the caller is signed in.

## Known limits (fine for launch, worth watching)

- Any signed-in user can add rows to the shared `instruments` table via `get_or_create_instrument`.
  Since Dec 2026 the function validates every argument (symbol format and length, option fields, currency,
  exchange) and takes multipliers and underlyings from the database, so one user cannot change how
  another user's trades are priced. The one input still trusted is the multiplier for a futures root
  missing from `futures_specs`. Padding the table with valid-looking symbols is capped per user per day by
  `max_new_instruments_per_day`; a determined attacker with many accounts could still add some, so watch the
  `instruments` row count and keep CAPTCHA and email confirmation on for sign-up.
- Browser sessions live in `localStorage`, so any cross-site scripting bug would expose them. Keep
  user text out of `innerHTML`; use `textContent`. Consider a Content-Security-Policy header once the
  site moves off GitHub Pages (Pages cannot set headers).

## Plan limits enforced in the database (port these when the backend takes over)

Limits live in `plans.limits` (JSON). A missing key or null means unlimited. Changing a number is a data
change; the enforcement is in these triggers and policies, which the backend should reproduce or keep.

| Limit key | Free plan | Enforced by | Error |
| --- | --- | --- | --- |
| `max_trade_lists` | 2 | trigger `trade_lists_enforce_limit` (`enforce_trade_list_limit`) | `P0001`, hint `trade_list_limit_reached` |
| `max_screenshots_total` | 5 | trigger `trade_attachments_enforce_limit` (`enforce_attachment_limit`) and storage policy "Screenshot uploads respect the plan limit" (`private.can_store_screenshot`) | `P0001`, hint `screenshot_limit_reached`; upload refused with a permission error |
| `max_screenshots_per_trade` | 1 | same trigger and policy | same |
| `max_trades` | 150 | trigger `trades_enforce_limit` (`enforce_trade_limit`) | `P0001`, hint `trade_limit_reached` |
| `max_new_instruments_per_day` | 200 | inside `get_or_create_instrument` (counts `instruments.created_by` over the last 24 hours; looking up an existing symbol never counts) | `P0001`, hint `instrument_limit_reached` |

- Decided Dec 2026: free users get 5 screenshots in total and at most 1 per trade.
- All free-plan limits above are enforced in the database. Messages are written to be shown to the user as is; switch on the error `hint` for upgrade prompts.
- A bulk import that would pass `max_trades` fails at the first trade over the cap, and the whole import statement rolls back, so the backend should check the count before importing and offer a partial import.
- Screenshot files are stored as `<user id>/<trade id>/<file>` in the private `trade-attachments` bucket,
  10 MB per file, images only. The storage policy counts files, so uploading a file without saving its
  `trade_attachments` row does not get around the limit.
- Both checks lock per user (`pg_advisory_xact_lock`) so two browser tabs can't both slip under a limit.

## Verify it yourself (2 minutes)

1. Supabase Dashboard > SQL Editor > New query.
2. Paste the contents of `supabase/tests/rls_audit.sql` and run it. It is read-only.
3. Every query must return zero rows, except: query 5 should list only `asset_classes`, `brokers`,
   `futures_specs`, `plans` (SELECT); query 7 should list only `get_or_create_instrument`; query 9
   should end with "permission denied for table trades".
4. Dashboard > Advisors > Security: fix anything marked as an error.
5. Make two test accounts. Add a trade as account A, then confirm account B sees none of it.

## Auth settings to switch on (Dashboard, not in the repo)

Authentication > Sign In / Providers > Email:
- Confirm email: **on** (stops fake sign-ups and typo'd addresses).
- Minimum password length: **10 or more**, and require letters and numbers.
- Secure password change and "leaked password protection" (HIBP): **on** where your plan offers it.

Authentication > URL Configuration:
- Site URL: the real site address. Redirect URLs: only the exact pages you use
  (the GitHub Pages address, `http://localhost:8000/**` for development). No wildcards for whole
  domains, and update this list when the site moves to its own domain.

Authentication > Rate Limits and Attack Protection:
- Keep the default sign-up, sign-in and email limits; lower the email limit if you see abuse.
- CAPTCHA (Cloudflare Turnstile or hCaptcha): **on** for sign-up and password reset before launch.
  It needs a small change to the sign-up and reset forms to send the CAPTCHA token.

Authentication > Sessions: set a session time limit and inactivity timeout if you want users logged
out automatically (paid plans).

Other:
- Project Settings > API: leave "Exposed schemas" at `public` only; do not expose `auth` or `storage`.
- Enable database backups (Point in Time Recovery on paid plans) before holding customer data.
- **Use a separate Supabase project for production** if you can. Test accounts and experiments then
  never share a database with customers. The migrations in `supabase/migrations/` rebuild the schema
  in minutes on a fresh project.
