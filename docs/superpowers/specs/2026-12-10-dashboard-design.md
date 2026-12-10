# Dashboard (/app/dashboard) design

Approved answers from John's grill-me session, 2026-12-10.

## Intent
A first look at how trading is going for a chosen period, market and list. Frontend only; data comes from one backend call, `GET /dashboard` (backend PR 23).

## What counts
- Closed trades with a P&L only. Open or incomplete trades show in Recent trades, not in stats.
- A trade sits on its close day in the profile time zone.
- Default period: last 7 days. Presets: 7 days, 30 days, 90 days, Year to date, All time, Custom.
- Filters: period, market (all, stocks, options, futures, crypto), list (all or one). Kept in the page URL.

## Page contents
1. Six headline tiles: Net P&L, Win rate, Profit factor, Avg win / avg loss, Expectancy, Avg R. "–" when there is no data.
2. Risk discipline card, shown only when a planned risk exists in scope: planned risk, average actual risk, trades over plan. Hidden otherwise.
3. Best setup and costliest habit cards. Costliest habit says "No costly habits in this period" when no tag loses.
4. Equity curve and drawdown curve (same hover and period behavior).
5. Compact month calendar (7 columns, month of the end date, step back/forward, +/- sign plus color). Links to a later full Calendar page.
6. Per-market cards (stocks, options, futures, crypto); click sets the market filter.
7. Recent trades: latest 5, "View all" to the trade log.
8. Empty state: welcome card with Add trade and Import buttons.
9. "Dashboard" link in the app header navigation.

## Optional planned risk
Each list has an optional starting balance and planned risk %, set in Settings > Lists, labeled "Planned risk per trade (% of list balance)". Everything works with none set. With a list selected, its planned risk is used; with all lists, each trade uses its own list's planned risk. Avg R is measured against planned risk where it exists.

## Non-goals (planned later)
- Compare with previous period.
- Full Calendar page with an 8th weekly "Week n" total column.

## Approaches
Single `GET /dashboard` call (chosen) vs several RPC calls from the browser: one call keeps the browser simple and the numbers consistent.

## Left to the builder
Chart drawing (inline SVG, no new dependency), exact layout using the existing Pop Market theme.
