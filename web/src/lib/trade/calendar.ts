/** Calendar page logic that needs no server: the month grid, shading and the filters kept in the address. */
import type { CalendarDay, CalendarWeek } from '#lib/api/calendar-core.ts';
import { MARKETS } from './dashboard.ts';

export type CalendarView = 'month' | 'year';
export type CalendarFilters = { view: CalendarView; month: string; year: number; market?: string; list?: string };

/** -4 (deep loss) to 4 (big gain); 0 for a flat day. Scaled against the month's biggest day. */
export type Shade = -4 | -3 | -2 | -1 | 0 | 1 | 2 | 3 | 4;
export type GridCell = { date: string; day: number; row: CalendarDay | null; shade: Shade };
export type GridRow = { cells: (GridCell | null)[]; total: CalendarWeek | null };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTH_NAMES = MONTHS;

export function monthLabel(month: string): string {
  const [year, mon] = month.split('-').map(Number);
  return `${MONTHS[mon - 1]} ${year}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function shadeLevel(net: number, maxAbs: number): Shade {
  if (!net || !maxAbs) return 0;
  const step = Math.min(4, Math.max(1, Math.ceil((Math.abs(net) / maxAbs) * 4)));
  return (net > 0 ? step : -step) as Shade;
}

/** A month as rows of seven days starting on Sunday, with each row's week total from the server. Blank cells are null. */
export function buildMonthGrid(month: string, days: CalendarDay[], weeks: CalendarWeek[]): { label: string; rows: GridRow[] } {
  const [year, mon] = month.split('-').map(Number);
  const lead = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const byDate = new Map(days.map((r) => [r.date, r]));
  const maxAbs = days.reduce((m, r) => Math.max(m, Math.abs(r.net_pnl)), 0);
  const cells: (GridCell | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= count; d++) {
    const date = `${month}-${String(d).padStart(2, '0')}`;
    const row = byDate.get(date) ?? null;
    cells.push({ date, day: d, row, shade: row ? shadeLevel(row.net_pnl, maxAbs) : 0 });
  }
  while (cells.length % 7) cells.push(null);
  const rows: GridRow[] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push({ cells: cells.slice(i, i + 7), total: weeks[i / 7] ?? null });
  return { label: monthLabel(month), rows };
}

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function parseCalendarFilters(params: { get(name: string): string | null }, today: string): CalendarFilters {
  const monthParam = params.get('month');
  const yearParam = params.get('year');
  const view: CalendarView = params.get('view') === 'year' ? 'year' : 'month';
  const year = yearParam && /^\d{4}$/.test(yearParam) ? Number(yearParam) : monthParam && MONTH_RE.test(monthParam) ? Number(monthParam.slice(0, 4)) : Number(today.slice(0, 4));
  const month = monthParam && MONTH_RE.test(monthParam) ? monthParam : yearParam && /^\d{4}$/.test(yearParam) ? `${yearParam}-12` : today.slice(0, 7);
  const market = params.get('market');
  const list = params.get('list');
  return {
    view,
    month,
    year,
    ...(market && MARKETS.some((m) => m.id === market) ? { market } : {}),
    ...(list ? { list } : {})
  };
}

export function calendarParams(f: CalendarFilters, today: string): URLSearchParams {
  const p = new URLSearchParams();
  if (f.view === 'year') {
    p.set('view', 'year');
    if (f.year !== Number(today.slice(0, 4))) p.set('year', String(f.year));
  } else if (f.month !== today.slice(0, 7)) {
    p.set('month', f.month);
  }
  if (f.market) p.set('market', f.market);
  if (f.list) p.set('list', f.list);
  return p;
}
