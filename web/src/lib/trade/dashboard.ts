/** Dashboard rules that need no browser: periods, filters kept in the URL, and number formatting. */

export type PeriodId = '7d' | '30d' | '90d' | 'ytd' | 'all' | 'custom';
export const DEFAULT_PERIOD: PeriodId = '7d';

export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: 'ytd', label: 'Year to date' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom' }
];

export const MARKETS: { id: string; label: string }[] = [
  { id: 'stock', label: 'Stocks' },
  { id: 'option', label: 'Options' },
  { id: 'future', label: 'Futures' },
  { id: 'crypto', label: 'Crypto' }
];

export type DashboardFilters = { period: PeriodId; from?: string; to?: string; market?: string; list?: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Today's date (YYYY-MM-DD) in the given IANA zone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** The from/to days for a preset; `today` is the date in the profile time zone. Custom and all time have no preset range. */
export function periodRange(id: PeriodId, today: string): { from?: string; to?: string } {
  switch (id) {
    case '7d':
      return { from: addDays(today, -6), to: today };
    case '30d':
      return { from: addDays(today, -29), to: today };
    case '90d':
      return { from: addDays(today, -89), to: today };
    case 'ytd':
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
    default:
      return {};
  }
}

export function parseFilters(params: { get(name: string): string | null }, today: string): DashboardFilters {
  const raw = params.get('period');
  const period = PERIODS.some((p) => p.id === raw) ? (raw as PeriodId) : DEFAULT_PERIOD;
  const filters: DashboardFilters = { period };
  if (period === 'custom') {
    const from = params.get('from') ?? '';
    const to = params.get('to') ?? '';
    if (DATE.test(from)) filters.from = from;
    if (DATE.test(to)) filters.to = to;
  }
  const market = params.get('market');
  if (market && MARKETS.some((m) => m.id === market)) filters.market = market;
  const list = params.get('list');
  if (list) filters.list = list;
  void today;
  return filters;
}

export function filtersToParams(f: DashboardFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (f.period !== DEFAULT_PERIOD) params.set('period', f.period);
  if (f.period === 'custom') {
    if (f.from) params.set('from', f.from);
    if (f.to) params.set('to', f.to);
  }
  if (f.market) params.set('market', f.market);
  if (f.list) params.set('list', f.list);
  return params;
}

export function customRangeError(from?: string, to?: string): string | null {
  if (!from || !to) return 'Pick both dates.';
  if (from > to) return 'The start date must not be after the end date.';
  return null;
}

const DASH = '–';

export function formatMoney(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return DASH;
  const abs = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (n === 0) return `$${abs}`;
  return `${n < 0 ? '-' : '+'}$${abs}`;
}

export function formatPct(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return DASH;
  return `${Math.round(n * 1000) / 10}%`;
}

export function formatRatio(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return DASH;
  return n.toFixed(2);
}

export function formatR(n: number | null | undefined): string {
  const text = formatRatio(n);
  return text === DASH ? text : `${text}R`;
}
