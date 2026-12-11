# Calendar page: design

Agreed with John on 2026-12-11 (grill-me round, site and server threads).

## Goal
A full Calendar page at `/app/calendar` that shows results by day, week and month, with a year view. It replaces the small calendar on the Dashboard, which is removed.

## Behavior
1. Month view: seven day columns (Sunday first) plus a Total column ("Week 1", "Week 2" and so on). Week totals count only days inside the shown month. Total shows net P&L and trade count.
2. Each day cell shows net P&L and trade count. Shading scales with the size of the result against the month's biggest day (four steps, green for gains, red for losses).
3. Month summary strip: net P&L, trades, trading days, winning days, losing days, best day, worst day.
4. Click a day: a side panel lists that day's closed trades (symbol, direction, setup, net P&L), with a "View in trade log" link. Escape or the close button dismisses it.
5. Year view: twelve month cards (net P&L, trades, winning/losing days), shaded the same way; a year summary strip with best and worst month. Clicking a month opens it in month view.
6. Filters: view (Month/Year), market and list. They live in the address so the page can be shared and survives reload. Month arrows and a Today button replace a date range.
7. Counting rule: same as the Dashboard. Only closed trades with a P&L count, each on the day it closed in the profile time zone.
8. Navigation: "Calendar" in the app header next to Dashboard. The Dashboard mini calendar is removed (John, 2026-12-11).

## API (backend PR 24)
`GET /calendar` (month, days, weeks, month totals), `GET /calendar/day` (trades closed that day), `GET /calendar/year` (twelve months and year totals). Documented in the backend `docs/api-contract.md`.

## Not in scope
Monday-start weeks (the server supports it; no setting yet), day notes, export.
