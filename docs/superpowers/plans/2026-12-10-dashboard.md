# Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build /app/dashboard in the SvelteKit site (`web/`) from one `GET /dashboard` call, plus optional planned-risk settings on lists.

**Architecture:** A pure API module (`dashboard-core.ts`, same pattern as `lists-core.ts`) feeds a page made of small presentational components. Pure helpers (`dashboard.ts`: periods, URL state, chart geometry, calendar grid, formatting) hold all logic so it is unit-tested without a browser. Charts are inline SVG, no new dependency.

**Tech Stack:** SvelteKit 3, Svelte 5 runes, TypeScript, Vitest, existing Pop Market CSS tokens.

**Spec:** `docs/superpowers/specs/2026-12-10-dashboard-design.md`. Backend contract: `docs/api-contract.md` in tradelab-backend (PR 23).

## Global Constraints

- Default period is the last 7 days; presets 7d, 30d, 90d, Year to date, All time, Custom.
- Market ids are `stock`, `option`, `future`, `crypto`. `from`/`to` are inclusive `YYYY-MM-DD` days in the profile time zone; `time_zone` is always sent.
- Filters live in the URL (`?period=7d&market=stock&list=<id>&from=&to=`); a refresh keeps them.
- Planned risk is optional everywhere; every number works with none set. The risk card shows only when `risk.planned_risk_amount !== null`.
- Gain/loss is never color alone: show a +/− sign.
- Labels explain themselves: "Planned risk per trade (% of list balance)".
- Money are numbers; `win_rate` is 0 to 1; `drawdown_pct` is a fraction <= 0 or null.
- No new npm dependencies. Tests run with `cd web && npm test`.

## Review Focus

- Period with no trades: tiles show "–", charts show an empty message, no NaN or crash.
- Profit factor null/Infinity (no losing trades): shown as "–" or "∞", never "NaN".
- Calendar month with 28 to 31 days and weeks starting Sunday: leading/trailing blanks correct.
- Custom range with `from` after `to` or only one end: not sent; the user sees a message.
- API failure or not connected: readable error, page does not blank.
- List deleted while its id is in the URL (404 not_found): fall back to all lists with a notice.

---

### Task 1: Dashboard API module

**Files:**
- Create: `web/src/lib/api/dashboard-core.ts`, `web/src/lib/api/dashboard.ts`
- Test: `web/src/lib/api/dashboard.test.ts`

**Interfaces:**
- Produces: types `DashboardData` (the contract's response: `period`, `risk`, `stats`, `daily`, `best_setup`, `costliest_habit`, `by_market`, `recent_trades`, `has_trades`), `DashboardQuery = { time_zone: string; from?: string; to?: string; market?: string; list_id?: string; recent?: number }`; `createDashboardApi(api: Api): { getDashboard(q: DashboardQuery, signal?: AbortSignal): Promise<DashboardData | null> }` (null when not connected). `dashboard.ts` exports the bound `getDashboard`.

- [ ] **Step 1: Write failing tests** in `dashboard.test.ts`: `getDashboard` calls `GET /dashboard?time_zone=America%2FPhoenix&from=2026-12-04&to=2026-12-10&market=stock` (omits undefined params, `%20` not `+`); returns null and makes no request when `connected` is false.
- [ ] **Step 2: Run** `cd web && npx vitest run src/lib/api/dashboard.test.ts`; expect FAIL (module missing).
- [ ] **Step 3: Implement** `createDashboardApi` in `dashboard-core.ts`, binding in `dashboard.ts` like `lists.ts`.
- [ ] **Step 4: Run** the same command; expect PASS.
- [ ] **Step 5: Commit** `feat: dashboard API module`.

### Task 2: Planned risk on lists

**Files:**
- Modify: `web/src/lib/trade/lists.ts`, `web/src/lib/api/lists-core.ts`, `web/src/lib/components/settings/ListsSection.svelte`
- Test: `web/src/lib/trade/lists.test.ts`, `web/src/lib/api/lists.test.ts`

**Interfaces:**
- Produces: `List` and `ListInput` gain `starting_balance: number | null` and `planned_risk_pct: number | null`. `validateListInput` accepts optional `starting_balance?: string | number | null`, `planned_risk_pct?: string | number | null` (blank means null); errors keyed `starting_balance` ("Enter a balance above 0.") and `planned_risk_pct` ("Enter a percentage above 0 and up to 100."). Existing test fixtures gain the two fields as null.

- [ ] **Step 1: Write failing tests**: blank values give `null`; `'25000'` and `'1.5'` parse to numbers; `0`, `-1`, `'abc'` error; pct `101` errors, `100` ok; `updateList` PATCH sends `starting_balance: null` to clear; offline stand-in keeps the fields.
- [ ] **Step 2: Run** `npx vitest run src/lib/trade/lists.test.ts src/lib/api/lists.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** validation and API pass-through; in `ListsSection.svelte` add two optional inputs "Starting balance (optional)" and "Planned risk per trade (% of list balance, optional)" with a one-line hint ("Used on the Dashboard to measure how much you risk against your plan. Leave blank to skip."), and show both in the list row when set.
- [ ] **Step 4: Run** the tests; expect PASS. Run `npm run check`; expect 0 errors.
- [ ] **Step 5: Commit** `feat: optional starting balance and planned risk on lists`.

### Task 3: Dashboard helpers (periods, URL state, formatting)

**Files:**
- Create: `web/src/lib/trade/dashboard.ts`
- Test: `web/src/lib/trade/dashboard.test.ts`

**Interfaces:**
- Produces:
  - `type PeriodId = '7d' | '30d' | '90d' | 'ytd' | 'all' | 'custom'`; `DEFAULT_PERIOD: PeriodId = '7d'`.
  - `periodRange(id: PeriodId, today: string): { from?: string; to?: string }` where `today` is `YYYY-MM-DD` in the profile zone; 7d = today minus 6 days through today; ytd starts Jan 1; all returns `{}`.
  - `todayIn(timeZone: string, now?: Date): string`.
  - `parseFilters(params: URLSearchParams, today: string): DashboardFilters` and `filtersToParams(f: DashboardFilters): URLSearchParams` with `DashboardFilters = { period: PeriodId; from?: string; to?: string; market?: string; list?: string }`; invalid values fall back to defaults; default period is omitted from the URL.
  - `customRangeError(from?: string, to?: string): string | null` ("Pick both dates." / "The start date must not be after the end date.").
  - `formatMoney(n: number | null, currency?: string): string` (sign shown, "–" for null), `formatPct(n: number | null): string` (0.5 gives "50%"), `formatRatio(n: number | null): string` (null or non-finite gives "–"), `formatR(n: number | null): string`.

- [ ] **Step 1: Write failing tests** with exact values: `periodRange('7d','2026-12-10')` equals `{from:'2026-12-04',to:'2026-12-10'}`; `'ytd'` gives from `2026-01-01`; `'all'` gives `{}`; `parseFilters(new URLSearchParams(''), t).period` is `'7d'`; garbage `period=zzz` falls back to `'7d'`; round trip of `{period:'30d',market:'stock'}`; `customRangeError('2026-12-10','2026-12-01')` returns the message; `formatMoney(-12.5)` is `-$12.50`, `formatMoney(1200)` is `+$1,200.00`, `formatMoney(null)` is `–`; `formatRatio(Infinity)` is `–`; `formatPct(0.5)` is `50%`.
- [ ] **Step 2: Run** `npx vitest run src/lib/trade/dashboard.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** with date math done on `YYYY-MM-DD` strings via UTC `Date` (no local-zone drift); `todayIn` uses `Intl.DateTimeFormat('en-CA', { timeZone })`.
- [ ] **Step 4: Run**; expect PASS.
- [ ] **Step 5: Commit** `feat: dashboard period, URL and formatting helpers`.

### Task 4: Chart and calendar geometry

**Files:**
- Create: `web/src/lib/trade/dashboard-charts.ts`
- Test: `web/src/lib/trade/dashboard-charts.test.ts`

**Interfaces:**
- Consumes: `DashboardData['daily']` rows from Task 1.
- Produces:
  - `linePoints(values: number[], w: number, h: number, pad: number, domain?: [number, number]): { x: number; y: number }[]` (one point per value, evenly spaced; flat series centered; empty array for none).
  - `pathD(points: {x:number;y:number}[]): string` (`M x y L x y …`, empty string for none).
  - `monthGrid(month: string, daily: DailyRow[]): { label: string; weeks: ({ date: string; day: number; row: DailyRow | null } | null)[][] }` where `month` is `YYYY-MM`, weeks start Sunday, `null` pads blanks.
  - `shiftMonth(month: string, delta: number): string`.

- [ ] **Step 1: Write failing tests**: `monthGrid('2026-12', [])` has Dec 1 2026 (Tuesday) in column index 2 with two leading nulls, 31 dated cells, 5 weeks; Feb 2026 has 28 cells; a daily row on `2026-12-03` lands on that cell; `shiftMonth('2026-01',-1)` is `2025-12`; `linePoints([5,5,5],100,50,5)` puts all y at 25; `pathD([])` is `''`.
- [ ] **Step 2: Run** `npx vitest run src/lib/trade/dashboard-charts.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** the four functions (pure).
- [ ] **Step 4: Run**; expect PASS.
- [ ] **Step 5: Commit** `feat: dashboard chart and calendar geometry`.

### Task 5: Dashboard page and components

**Files:**
- Create: `web/src/routes/(app)/app/dashboard/+page.svelte`, `web/src/lib/styles/pages/dashboard.css`, `web/src/lib/components/dashboard/{FilterBar,StatTiles,RiskCard,HighlightCards,LineChart,MonthCalendar,MarketCards,RecentTrades,EmptyState}.svelte`

**Interfaces:**
- Consumes: Tasks 1, 3, 4; `getProfile` (`#lib/api/profile.ts`) for `timezone`; `getLists` for the List filter.
- Produces: page at `/app/dashboard`. `LineChart` props: `{ title: string; points: { date: string; value: number }[]; kind: 'equity' | 'drawdown'; format: (n: number) => string }`, hover/focus shows date and value; shows "No closed trades in this period." when empty.

- [ ] **Step 1: Build the page** loading profile and lists, then `getDashboard` on every filter change (abort the previous request), writing filters to the URL with `goto(..., { replaceState: true, keepFocus: true })`. States: loading skeleton, error alert with retry, empty state when `has_trades` is false, normal.
- [ ] **Step 2: Components** per the spec order: filter bar (period presets as a segmented control, custom date inputs with `customRangeError`, market select, list select), six tiles (Avg win / avg loss as one tile "avg win / avg loss"), risk card (only if `planned_risk_amount !== null`: planned, average actual, trades over plan), best setup / costliest habit (null gives "No costly habits in this period" / "No setups with closed trades yet"), equity and drawdown `LineChart`s, `MonthCalendar` (month of `to`, or the latest day with data for All time; prev/next; +/− sign; "Full calendar coming soon" text link omitted until the page exists), market cards (button sets market filter), recent trades (5 rows, "View all" links `/app/trades`).
- [ ] **Step 3: Style** with existing Pop Market tokens in `dashboard.css`; responsive down to 360px; respects `prefers-reduced-motion`; staggered fade-in on first load.
- [ ] **Step 4: Verify** `npm run check` (0 errors), `npm test` (all pass), `npm run build` (succeeds); run `npm run dev`, open `/app/dashboard` with Playwright, screenshot at 1280 and 390 widths, and confirm the empty state and the stat layout render. State plainly if the live API cannot be reached and what was verified against a mocked response instead.
- [ ] **Step 5: Commit** `feat: Dashboard page`.

### Task 6: Navigation, checklists, hand-off

**Files:**
- Modify: `web/src/lib/components/SiteHeader.svelte` (add `{ href: '/app/dashboard', label: 'Dashboard' }` first in `appLinks`), `docs/feature-checklists/features.json` and rebuilt HTML (statuses: Dashboard features and "Dashboard link" to `built`; add "Full Calendar page with weekly totals" as `planned`), project copies under `/mnt/project-files/feature-checklists/`.

- [ ] **Step 1: Add the link**, run `npm run check`; expect 0 errors.
- [ ] **Step 2: Update** features.json in both locations and run `python3 build.py`.
- [ ] **Step 3: Commit, push** branch `claude/project-thread-6vdub3`, open PR to `develop` (attribution lines per project rules), assign and request review from John.
- [ ] **Step 4: After merge**: Jira TRAD issues and a Confluence page for the Dashboard design (project workflow rule 4).
