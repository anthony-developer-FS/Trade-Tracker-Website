# Add Trade: accounts, contract matching, live P&L Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the planned Add Trade features in the browser (accounts, futures and options matching, live P&L preview, plan limits, screenshot rule) plus "Move to account" on the Trades page, with every data call a stub.

**Architecture:** Pure TypeScript modules in `web/src/lib/trade/` hold the rules (limits, math, matching, account validation) and are unit-tested with Vitest. Stub API functions in `web/src/lib/api/` return demo data and `not_connected`, like `submitTrade`. The existing vanilla-DOM page scripts in `web/src/lib/legacy/` import those modules; one shared account dialog is reused on Add Trade, Import and Trades.

**Tech Stack:** SvelteKit 3 (static), TypeScript, Vitest (new dev dependency), plain DOM scripts.

**Spec:** `docs/superpowers/specs/2026-12-01-add-trade-accounts-matching-live-pnl-design.md` (approved by John; futures multiplier is user-chosen, table value only a suggestion). Backend contract: the "TradeLab Backend Handoff" Claude Doc.

## Global Constraints

- Front end only: nothing is stored anywhere, no Supabase calls added, no localStorage.
- Limits are named constants in one file: `FREE_MAX_ACCOUNTS = 2`, `FREE_MAX_TRADES = 150`, `FREE_MAX_SCREENSHOTS = 5`, `FREE_MAX_SCREENSHOTS_PER_TRADE = 1`.
- Label for trades without an account is one constant, `NO_ACCOUNT_LABEL = 'Main'`.
- Account name: required, 1 to 60 characters after trimming, unique per user ignoring case.
- Screenshots: images only, 10 MB each (existing rule).
- Limit errors from the server arrive as Postgres `P0001` with a readable message and a hint (`trade_limit_reached`, `screenshot_limit_reached`, `instrument_limit_reached`); show the message text as is.
- Client P&L math must equal `recalculate_trade()`: gross = `min(open qty, close qty) x (exit - entry) x multiplier x (+1 long / -1 short)`, fees = sum of fill fees, net = gross - fees, status closed when close qty >= open qty, entry/exit rounded to 8 decimals, money to 4.
- Multipliers: stock 1, crypto 1, option 100, future = the user's chosen value.
- Work on branch `claude/project-thread-fjzqst`, PR into `develop`. Keep the design language (existing CSS classes); no new fonts or colors.
- Every task that changes a payload field, form id/name/data- hook, limit or validation rule also updates the Front-End Reference Claude Doc (Task 8 collects it).

## Review Focus

- Fills with only an opening side (open trade): preview shows status Open, no exit, gross P&L 0 (not NaN).
- Closing quantity larger than opening quantity: warn, preview uses the opening quantity.
- Short trades: sign is -1 and the opening fill is the sell.
- Empty, zero or non-numeric multiplier on futures: blocks saving with a message; unknown roots start empty.
- Symbols with odd spacing or case: `esz6`, `ESZ26`, ` AAPL  261218C00150000 `, `BTC/USD`.
- Account name collisions that differ only by case or surrounding spaces; third account at the limit.
- Dropping a second screenshot on a trade, or a sixth in total, shows the limit message instead of silently ignoring it.
- Money rounding: 0.1 + 0.2 style fills round to 4 decimals like the server.

---

### Task 1: Test runner and limits constants

**Files:**
- Modify: `web/package.json` (add `vitest` dev dependency, scripts `test` = `vitest run`)
- Create: `web/vitest.config.ts`, `web/src/lib/trade/limits.ts`, `web/src/lib/trade/limits.test.ts`

**Interfaces:**
- Produces: `FREE_MAX_ACCOUNTS`, `FREE_MAX_TRADES`, `FREE_MAX_SCREENSHOTS`, `FREE_MAX_SCREENSHOTS_PER_TRADE`, `NO_ACCOUNT_LABEL` (named exports, values in Global Constraints); `usageText(used: number, max: number, noun: string): string` returning e.g. `"2 of 2 accounts used"`; `isAtLimit(used: number, max: number): boolean`; `limitMessage(hint: string | null, fallback: string): string` mapping the three database hints to the messages in the Backend Handoff doc.

- [ ] **Step 1: Write failing tests** in `limits.test.ts`: `usageText(2, 2, 'accounts') === '2 of 2 accounts used'`; `isAtLimit(150, FREE_MAX_TRADES)` is true and `isAtLimit(149, FREE_MAX_TRADES)` is false; `limitMessage('trade_limit_reached', 'x') === 'Your plan allows up to 150 trades. Upgrade to add more.'`; unknown hint returns the fallback.
- [ ] **Step 2: Run** `cd web && npm install && npx vitest run` and confirm FAIL (module missing).
- [ ] **Step 3: Implement** `limits.ts` and `vitest.config.ts` (environment `node`, include `src/**/*.test.ts`, alias `#lib` to `src/lib`).
- [ ] **Step 4: Run** `npx vitest run`, expect PASS.
- [ ] **Step 5: Commit** `feat(web): add vitest and free-plan limit constants`.

### Task 2: Trade math module and parity fixtures

**Files:**
- Create: `web/src/lib/trade/trade-math.ts`, `web/src/lib/trade/trade-math.test.ts`, `web/src/lib/trade/fixtures/trade-math-cases.json`, `supabase/tests/trade_math_parity.sql`

**Interfaces:**
- Consumes: nothing.
- Produces: `type Fill = { side: 'buy' | 'sell'; quantity: number; price: number; fees: number; executedAt: string }`; `type TradeInput = { direction: 'long' | 'short'; multiplier: number; plannedRisk: number | null; fills: Fill[] }`; `type TradeSummary = { quantity: number; avgEntry: number | null; avgExit: number | null; gross: number; fees: number; net: number; status: 'open' | 'closed'; rMultiple: number | null; holdMinutes: number | null; closeExceedsOpen: boolean }`; `summarizeTrade(input: TradeInput): TradeSummary`.

- [ ] **Step 1: Write the fixtures** (JSON array of `{ name, input, expected }`, at least: long stock closed, short stock closed, scale in then out, open trade (no exit), ES future multiplier 50, MES chosen multiplier 5, option multiplier 100, close qty above open qty, fee rounding `0.1 + 0.2`). Compute `expected` by hand from the Global Constraints formulas.
- [ ] **Step 2: Write failing tests** in `trade-math.test.ts` that loop over the fixtures and `expect(summarizeTrade(c.input)).toMatchObject(c.expected)`, plus named tests: open trade gives `gross === 0`, `status === 'open'`, `avgExit === null`; `closeExceedsOpen` true when closing more than opening; rMultiple is `net / plannedRisk` and null without planned risk; holdMinutes is last minus first fill.
- [ ] **Step 3: Run** `npx vitest run trade-math` and confirm FAIL.
- [ ] **Step 4: Implement** `summarizeTrade` following the server's order of operations: opening side by direction, quantity-weighted averages, rounding with `Math.round(x * 10^d) / 10^d` (entry/exit 8, money 4).
- [ ] **Step 5: Run** the tests, expect PASS.
- [ ] **Step 6: Write `supabase/tests/trade_math_parity.sql`**: inside a transaction, for each fixture insert a trade with fills (and the instrument multiplier) for a test user, read `gross_pnl`, `fees`, `net_pnl`, `status`, `avg_entry_price`, `avg_exit_price`, and `raise exception` if any differs from the fixture's expected values; `rollback` at the end. Header comment says it is run against a scratch database (not production) and uses the same JSON file.
- [ ] **Step 7: Commit** `feat(web): add trade math module with shared fixtures`.

### Task 3: Contract matching (futures and options)

**Files:**
- Create: `web/src/lib/trade/contracts.ts`, `web/src/lib/trade/contracts.test.ts`

**Interfaces:**
- Produces: `FUTURES_SPECS: { root: string; name: string; multiplier: number }[]` (the 17 rows in the Backend Handoff doc); `parseFuturesSymbol(symbol: string): { root: string; month: string | null; year: string | null } | null` (strips trailing month code `FGHJKMNQUVXZ` plus 1 or 2 digits; case-insensitive, trims); `suggestFutures(symbol: string): { root: string; name: string; multiplier: number } | null` (null when the root is not in the table); `parseOccSymbol(symbol: string): { underlying: string; type: 'call' | 'put'; strike: number; expiration: string } | null` (accepts the 21-character OCC form with or without padding spaces); `describeOption(o: { underlying: string; type: 'call' | 'put'; strike: number; expiration: string }): string` returning e.g. `"AAPL 150C Dec 18"`.

- [ ] **Step 1: Write failing tests**: `suggestFutures('esz6')` gives root `ES`, multiplier 50; `suggestFutures('MESZ26')` gives `MES`, 5; `suggestFutures('ZZZ9')` is null; `parseOccSymbol(' AAPL  261218C00150000 ')` equals `{ underlying: 'AAPL', type: 'call', strike: 150, expiration: '2026-12-18' }`; `parseOccSymbol('AAPL')` is null; `describeOption` of that value is `'AAPL 150C Dec 18'`; a put with strike 152.5 prints `'152.5P'`.
- [ ] **Step 2: Run** `npx vitest run contracts`, expect FAIL.
- [ ] **Step 3: Implement** `contracts.ts`. The OCC regex is the same as in `get_or_create_instrument`: `^([A-Z0-9.]{1,6}) *([0-9]{6})([CP])([0-9]{8})$`, strike is the last 8 digits divided by 1000.
- [ ] **Step 4: Run** tests, expect PASS.
- [ ] **Step 5: Commit** `feat(web): add futures and option contract matching`.

### Task 4: Accounts rules and stub API

**Files:**
- Create: `web/src/lib/trade/accounts.ts`, `web/src/lib/trade/accounts.test.ts`, `web/src/lib/api/accounts.ts`
- Modify: `web/src/lib/api/trades.ts` (document the `instrument.multiplier` field in the header comment, add `getUsage` there or in accounts.ts consistently with the handoff doc)

**Interfaces:**
- Produces in `accounts.ts` (pure): `type Account = { id: string; name: string; broker_id: string; account_last4: string | null; is_paper: boolean }`; `BROKERS: { id: string; name: string }[]` (the 8 broker ids and names from the handoff doc); `validateAccountInput(input: { name: string; broker_id: string; account_last4?: string }, existing: Account[]): { ok: true; value: AccountInput } | { ok: false; errors: Record<string, string> }` enforcing the Global Constraints (trimmed name, 1 to 60, case-insensitive unique, broker required, last4 1 to 4 letters or digits).
- Produces in `api/accounts.ts` (stubs): `listAccounts(): Promise<Account[]>` (resolves a small demo list held in memory for the session), `createAccount(input): Promise<Account>`, `assignTradesToAccount(tradeIds: string[], accountId: string | null): Promise<{ updated: number }>`, `getUsage(): Promise<{ trades: number; accounts: number; screenshots: number }>`; each logs `[TradeLab] <name> is not connected to a server yet` like `submitTrade` and rejects `createAccount` with the limit message when the in-memory list already has `FREE_MAX_ACCOUNTS`.

- [ ] **Step 1: Write failing tests** for `validateAccountInput`: `' Swing '` collides with existing `'swing'`; 61 characters rejected; empty name rejected; `account_last4: '12345'` rejected; valid input returns trimmed name.
- [ ] **Step 2: Run** `npx vitest run accounts`, expect FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run** tests, expect PASS; run `npm run check`, expect no new type errors.
- [ ] **Step 5: Commit** `feat(web): add account rules and stub account API`.

### Task 5: Shared account picker dialog

**Files:**
- Create: `web/src/lib/legacy/accountPicker.js`, `web/src/lib/styles/components/dialog.css` (only if no existing dialog style fits; reuse `forms.css`/`cards.css` classes first)
- Modify: `web/src/routes/(app)/app/add-trade/+page.svelte` (Account select: replace the sample options with a placeholder `No account (Main)` and the `__new` option, keep `id="broker-account"`), `web/src/routes/(app)/app/import/+page.svelte` (same for `#import-account`), `web/src/lib/legacy/addTrade.js` (remove the "coming soon" block, call `initAccountPicker`), `web/src/lib/legacy/import.js` (call `initAccountPicker`)

**Interfaces:**
- Consumes: `listAccounts`, `createAccount`, `validateAccountInput`, `BROKERS`, `FREE_MAX_ACCOUNTS`, `usageText`.
- Produces: `initAccountPicker(select: HTMLSelectElement, opts?: { includeNone?: boolean; onChange?: (id: string | null) => void }): Promise<{ refresh(): Promise<void> }>` which fills the select from `listAccounts()`, shows `+ Add an account...` (disabled with the text from `usageText` at the limit), and on choosing it opens a `<dialog>` form (name, broker, optional last 4, paper flag) with field-level errors from `validateAccountInput`; on success selects the new account and fires `onChange`. A one-line hint under the select reads "Optional. Trades without an account show as Main."

- [ ] **Step 1: Implement** `accountPicker.js` (focus moves into the dialog and back, Escape cancels, errors in `.field__error`, buttons use existing `btn` classes).
- [ ] **Step 2: Wire** Add Trade and Import to it; remove the hard-coded sample account options.
- [ ] **Step 3: Verify in the browser**: `npm run dev`, open Add Trade; create two accounts (both appear and the second selects itself); the third attempt shows "2 of 2 accounts used" and the option is disabled; a duplicate name differing by case shows the error; Escape closes the dialog without changing the selection. Take a screenshot at 1280 and 390 px wide.
- [ ] **Step 4: Run** `npm run check` and `npx vitest run`, expect PASS.
- [ ] **Step 5: Commit** `feat(web): account picker dialog on Add Trade and Import`.

### Task 6: Add Trade: matching line, multiplier, live P&L, limits, screenshots

**Files:**
- Modify: `web/src/routes/(app)/app/add-trade/+page.svelte`, `web/src/lib/legacy/addTrade.js`, `web/src/lib/styles/pages/add-trade.css`, `web/src/lib/api/trades.ts`

**Interfaces:**
- Consumes: `summarizeTrade`, `suggestFutures`, `parseOccSymbol`, `describeOption`, `usageText`, `isAtLimit`, `limitMessage`, `getUsage`, limit constants.
- Produces: new markup hooks `#multiplier` (`name="multiplier"`, number input, futures only, shown with the existing `market-only market-only--future` pattern), `[data-match]` (live region under the symbol field), `[data-usage="trades"]` (meter), `[data-screenshot-count]`; payload gains `instrument.multiplier` (number or null).

- [ ] **Step 1: Matching line.** On symbol input: futures -> if `suggestFutures` hits, show `"Suggested for ES: E-mini S&P 500, x50"` and, when the multiplier field is empty or still holds the previous suggestion, fill it (a field the user edited is never overwritten); unknown root -> `"Unknown contract. Enter the point value."`. Options -> if the symbol parses as OCC, fill type, strike and expiration and show `describeOption`; otherwise build the same text from the fields.
- [ ] **Step 2: Multiplier field** `Multiplier ($ per point)`: required and above 0 for futures; invalid blocks save with `aria-invalid` and a message in the form alert. Not shown or sent for other markets (`null`).
- [ ] **Step 3: Live P&L.** On any input in the form, build a `TradeInput` (stocks 1, crypto 1, options 100, futures the field) and `summarizeTrade`; fill every `[data-summary=...]` hook using the existing display rules (always-signed money, `2.75R`, `1h 12m`); show `closeExceedsOpen` as a warning line, not a block; incomplete fills show `—`. Replace the summary note with: "Preview only. Saved numbers are calculated on our servers."
- [ ] **Step 4: Limits.** On load call `getUsage()` and show "X of 150 trades" (`usageText`) above the form; at the limit disable both save buttons and show the upgrade placeholder box (`Upgrade to add more trades`, no link target yet). On a rejected `submitTrade`, show the error message as is, and switch on its hint for `limitMessage`.
- [ ] **Step 5: Screenshots.** Change `MAX_SCREENSHOTS` from 10 to the per-trade constant (1); show "0 of 1 screenshot on this trade, N of 5 used" using `getUsage().screenshots`; a second file on one trade or a sixth in total shows `limitMessage('screenshot_limit_reached', ...)` in the alert instead of silently ignoring it; update the dropzone hint text.
- [ ] **Step 6: Verify in the browser** against these cases and read the summary values: (a) long stock buy 10 @ 100, sell 10 @ 110, fee 1 each -> gross 100, fees 2, net 98, Closed; (b) short ES (multiplier 50) sell 1 @ 6000, buy 1 @ 5990 -> gross 500; (c) MES with multiplier 5, 2 contracts, +4 points -> gross 40; (d) open trade shows Open and no exit; (e) OCC symbol `AAPL  261218C00150000` fills strike 150, call, 2026-12-18; (f) second screenshot refused with the message. Screenshot the page at 1280 and 390 px.
- [ ] **Step 7: Run** `npm run check` and `npx vitest run`, expect PASS.
- [ ] **Step 8: Commit** `feat(web): live P&L, contract matching, limits on Add Trade`.

### Task 7: Trades page: Main label, filter, Move to account

**Files:**
- Modify: `web/src/routes/(app)/app/trades/+page.svelte`, `web/src/lib/styles/pages/trades.css`; Create: `web/src/lib/legacy/trades.js` (init function called from the page's `onMount`)

**Interfaces:**
- Consumes: `listAccounts`, `assignTradesToAccount`, `NO_ACCOUNT_LABEL`, `initAccountPicker`.
- Produces: bulk action `data-action="move-to-account"` in `[data-bulk-bar]`; account filter options `All accounts`, `Main (no account)` (value `__none`), then the user's accounts; an account tag on each row (`Main` for none).

- [ ] **Step 1: Replace the sample account filter options** with the list from `listAccounts()` plus the `Main (no account)` option; show each row's account name (or `Main`) in a new "Account" column, keeping the stacked mobile layout.
- [ ] **Step 2: Wire selection**: row checkboxes and select-all show the bulk bar with the selected count; "Move to account..." opens the account picker dialog as a chooser (existing accounts plus Main plus `+ Add an account...`), calls `assignTradesToAccount`, updates the rows' account text, and announces "N trades moved to X." in `[data-page-alert]`.
- [ ] **Step 3: Verify in the browser**: select 2 rows, move to a new account, the Account column and the filter update; choose Main moves them back; filter `Main (no account)` shows only unassigned rows. Screenshot at 1280 and 390 px.
- [ ] **Step 4: Run** `npm run check` and `npx vitest run`, expect PASS.
- [ ] **Step 5: Commit** `feat(web): move trades between accounts on Trades page`.

### Task 8: Docs, reference doc and pull request

**Files:**
- Modify: `docs/feature-checklists/features.json`, `docs/features/mvp-trade-pages.md` (A4 text now says the client mirrors `recalculate_trade()` and the multiplier is user-chosen), `docs/feature-checklists/feature-checklists.html` (regenerated by `build.py`)

- [ ] **Step 1: Update `features.json`** for Add Trade (live P&L preview back to built, futures/options matching built with the user-chosen multiplier, account picker built, screenshot cap 1 per trade and 5 total, trade meter built), Import (account picker built) and Trades (Main label, account filter, Move to account built). Keep each feature's description and status current; screenshot cap and limit numbers recorded.
- [ ] **Step 2: Run** `python3 docs/feature-checklists/build.py` and open the generated HTML to check it renders.
- [ ] **Step 3: Update the Backend Handoff Doc** (https://claude.ai/artifact/JjD8B6eiwKDYUnPPzAcuZQ) so it matches the final code (function names, payload, constants), and the Front-End Reference Claude Doc for every changed hook, field, limit and validation rule.
- [ ] **Step 4: Run** `cd web && npx vitest run && npm run check && npm run build`, expect all pass.
- [ ] **Step 5: Push and open the PR into `develop`** with the required attribution header, assignee and review request, and the line "reference updated" in the description; paste the Task 6 and Task 7 browser results into the description.
