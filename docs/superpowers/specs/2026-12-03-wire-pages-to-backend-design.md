# Wire Add Trade, Import and accounts to the backend (design)

Agreed with John on 2026-12-03 (grill-me, Q1 to Q9). Backend contract: TradeLab-Backend `docs/api-contract.md` (stages 2 to 4).

## Decisions

- **Scope:** Add Trade save and edit (typed and imported trades), accounts and usage, Import (click-to-match popup with suggested mapping, preview with issue prompts, commit).
- **One copy per trade.** An account is a tag on a trade (`broker_account_id`). "All accounts" (every trade) is the default view on every page that lists trades or stats. There is no "Main": untagged trades are shown as **No account**.
- **Deleting an account** only clears the tag. The dialog says the trades stay in All accounts and that the account's own performance and stats go away. No archiving.
- **Usage meters** read `GET /usage`; a `null` limit reads "Unlimited". The server's `409 limit_reached` is the final word and shows as an upgrade prompt.
- **Import issues:** `position_crosses_zero` is always asked, one prompt per issue with "apply to all similar". Duplicates are listed and acknowledged (skip). `open_at_end` is a banner that must be dismissed before Commit. `date_order` shows three sample rows read both ways.
- **No overlap review** (changed 2026-12-03): imports are not compared with hand-typed trades, since that would block real trades that only look alike. Duplicates are the server's per-fill duplicates issue.
- **No API URL configured** (`PUBLIC_API_URL` empty): calls resolve `not_connected` as before, so the site still builds and runs without a backend.

## Shape

- `lib/api/http.ts`: pure client. Adds the bearer token, sends JSON or multipart, turns `{ error, message, ... }` into an `ApiError` with `status`, `code`, `fields`, `limit`, `body`.
- `lib/api/connection.ts`: the app's client, bound to `PUBLIC_API_URL` and the Supabase session.
- `lib/api/trades.ts`, `lib/api/accounts.ts`, `lib/api/imports.ts`: one function per route, same names the pages already use.
- Import flow logic (which issues are unanswered, applying "apply to all similar", whether Commit is allowed) lives in `lib/trade/import-flow.ts`, unit tested; the legacy page script only renders it.
