# Add Trade: accounts, contract matching, live P&L (design)

Status: awaiting approval. Size: a project (front end only).

## Intent
Finish the planned Add Trade features in the browser. A separate backend thread
will connect them later and move business logic out of Supabase triggers, so
every data call in this round is a **stub** behind a stable function signature,
like `submitTrade` today. Nothing is stored anywhere in this round.

## Goals
1. **Accounts (tracked accounts/strategies).** Optional label a trade can be filed under.
   - Pick on Add Trade and Import; "+ New account" mini form (name, broker, optional last 4, paper flag). One shared component.
   - Name is free text (a strategy or a broker), unique per user, max 60 chars.
   - Free plan: max 2 accounts. "Add account" disabled with a note at the limit.
   - Trades with no account display as **Main** (label text is a single constant; John may rename, e.g. "Tracked account").
   - Trades page: row checkboxes + "Move to account…" bulk action, Account filter gets a "Main (no account)" choice.
2. **Contract matching (futures and options).** As the user types, show what was recognized.
   - Futures: the user chooses the multiplier ($ per 1.0 point move). A "Multiplier" field is always shown for futures. A recognized root (`ESZ6` -> ES, `MESZ6` -> MES) only **suggests** a value from a client copy of the 17 `futures_specs` rows ("Suggested for ES: ×50"), and the user can overwrite it. The suggestion is a hint, never forced. Unknown roots start empty and the field is required. The chosen value is sent as `instrument.multiplier` (`p_multiplier`). Position size stays in the fills' quantity, so 1 micro or 2 contracts is just quantity.
   - Options: accept an OCC symbol (`AAPL  261218C00150000`) and fill type/strike/expiry, or build the contract from the fields; show "AAPL 150C Dec 18 · ×100".
   - The chosen multiplier feeds the live P&L.
3. **Live P&L preview.** Pure TypeScript module `src/lib/trade-math.ts` mirroring `recalculate_trade()`: opening side, weighted avg entry/exit, gross = min(open,close) x (exit-entry) x multiplier x direction, fees, net, status, R-multiple, hold time. Preview only; server numbers win. Summary note text changes accordingly.
4. **Free-plan limits.** Named constants in one file: `FREE_MAX_ACCOUNTS = 2`, `FREE_MAX_TRADES = 150`, `FREE_MAX_SCREENSHOTS = 5`. UI: "X of 150 trades" meter on Add Trade, upgrade placeholder at the limit, "2 of 2 accounts". Real enforcement is the backend's job.
5. **Screenshots.** The existing upload box is made to follow the rule: 1 screenshot per trade, 5 total per free user, 10 MB, images only (today it allows 10 per trade).

## Non-goals
Real saving, Supabase calls, edit mode, import parsing changes, an accounts settings page (rename/archive), billing.

## Approaches considered
- **Stubs behind stable signatures in `src/lib/api/` (chosen, your call).** Same pattern as `submitTrade`; backend swaps bodies.
- localStorage persistence: rejected, you said nothing is stored in this round.
- Direct Supabase calls: rejected, backend thread will own that.

## Constraints
SvelteKit in `web/`; feature branch into `develop`. Client math must match the server: the same example trades (JSON fixtures) are tested against `trade-math.ts` with Vitest, and the same fixtures get a SQL check against `recalculate_trade()` in `supabase/tests/`. Add Vitest as a dev dependency.

## Stub shapes (for the backend thread)
`listAccounts()`, `createAccount(input)`, `assignTradesToAccount(tradeIds, accountId|null)`, `getUsage()` returning `{ trades, accounts, screenshots }`, and `submitTrade` payload gains `instrument.multiplier` (the user's chosen futures multiplier). Stubs return demo data and say "not connected".

## Docs
`docs/feature-checklists/features.json` is updated (Add Trade, Trades, Import) and `build.py` re-run; `docs/features/mvp-trade-pages.md` A4 updated.

## Left to the builder
Visual details of the mini form and meter, in the existing design language.
