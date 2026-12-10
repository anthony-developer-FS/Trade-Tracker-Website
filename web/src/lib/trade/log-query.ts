/**
 * The Trade log's filters, sort and page as one small state object, and how it maps to the web address
 * (so refresh, back and shared links work) and to GET /trades. Pure: no document, no fetch.
 *
 * No default dates: with nothing chosen the From and To boxes are empty and every trade shows.
 */

export const SORTS = ['trade_date', 'symbol', 'net_pnl', 'r_multiple'] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZES = [25, 50, 100] as const;
export const MARKETS = ['stock', 'option', 'future', 'crypto'] as const;
export const NO_LIST = '__none';

export type LogState = {
  q: string;
  listId: string; // '' = all trades, NO_LIST, or a list id
  setupId: string;
  status: '' | 'open' | 'closed';
  from: string; // YYYY-MM-DD or ''
  to: string;
  market: '' | (typeof MARKETS)[number];
  sort: Sort;
  dir: 'asc' | 'desc';
  page: number;
  size: number;
  needsOnly: boolean;
};

export const DEFAULT_STATE: LogState = {
  q: '', listId: '', setupId: '', status: '', from: '', to: '', market: '',
  sort: 'trade_date', dir: 'desc', page: 1, size: 25, needsOnly: false
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function validDay(v: string | null): string {
  if (!v || !DAY.test(v)) return '';
  const [y, m, d] = v.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? v : '';
}

export function parseLogState(params: URLSearchParams): LogState {
  const get = (k: string) => params.get(k) ?? '';
  const status = get('status');
  const market = get('market');
  const sort = get('sort');
  const size = Number(get('size'));
  const page = Math.floor(Number(get('page')));
  return {
    q: get('q').trim().slice(0, 100),
    listId: get('list_id'),
    setupId: get('setup_id'),
    status: status === 'open' || status === 'closed' ? status : '',
    from: validDay(params.get('from')),
    to: validDay(params.get('to')),
    market: (MARKETS as readonly string[]).includes(market) ? (market as LogState['market']) : '',
    sort: (SORTS as readonly string[]).includes(sort) ? (sort as Sort) : 'trade_date',
    dir: get('dir') === 'asc' ? 'asc' : 'desc',
    page: page >= 1 ? page : 1,
    size: (PAGE_SIZES as readonly number[]).includes(size) ? size : 25,
    needsOnly: get('needs') === '1'
  };
}

/** The query string for the address bar: only what differs from the defaults. */
export function logStateToSearch(s: LogState): string {
  const p = new URLSearchParams();
  if (s.q) p.set('q', s.q);
  if (s.listId) p.set('list_id', s.listId);
  if (s.setupId) p.set('setup_id', s.setupId);
  if (s.status) p.set('status', s.status);
  if (s.from) p.set('from', s.from);
  if (s.to) p.set('to', s.to);
  if (s.market) p.set('market', s.market);
  if (s.sort !== 'trade_date') p.set('sort', s.sort);
  if (s.dir !== 'desc') p.set('dir', s.dir);
  if (s.page > 1) p.set('page', String(s.page));
  if (s.size !== 25) p.set('size', String(s.size));
  if (s.needsOnly) p.set('needs', '1');
  return p.toString();
}

/** Local midnight of a YYYY-MM-DD day, as an ISO instant (the user's own day, not UTC's). */
function startOfLocalDay(day: string, plusDays = 0): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d + plusDays).toISOString();
}

/** Query parameters for GET /trades in page mode. From is inclusive; To includes the whole of that day. */
export function toApiQuery(s: LogState): Record<string, string> {
  const q: Record<string, string> = {
    limit: String(s.size),
    offset: String((s.page - 1) * s.size),
    sort: s.sort,
    dir: s.dir
  };
  if (s.q) q.q = s.q;
  if (s.listId) q.list_id = s.listId === NO_LIST ? 'none' : s.listId;
  if (s.setupId) q.setup_id = s.setupId;
  if (s.status) q.status = s.status;
  if (s.from) q.from = startOfLocalDay(s.from);
  if (s.to) q.to = startOfLocalDay(s.to, 1);
  if (s.market) q.asset_class = s.market;
  if (s.needsOnly) q.incomplete = 'true';
  return q;
}

/** True when anything narrows the log (the "No results" state uses this). */
export function hasFilters(s: LogState): boolean {
  return Boolean(s.q || s.listId || s.setupId || s.status || s.from || s.to || s.market || s.needsOnly);
}

export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(total / size));
}

/** "1–25 of 144": the rows on this page. */
export function rangeLabel(total: number, page: number, size: number): { first: number; last: number } {
  if (total === 0) return { first: 0, last: 0 };
  const first = (page - 1) * size + 1;
  return { first, last: Math.min(total, first + size - 1) };
}

/** Page numbers to show, with null for a gap: 1 2 3 … 6. */
export function pageItems(page: number, pages: number): (number | null)[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const out: (number | null)[] = [];
  let prev = 0;
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - prev > 1) out.push(null);
    out.push(n);
    prev = n;
  }
  return out;
}

/** Clicking a column: the same column flips direction, a new one starts at its natural direction. */
export function nextSort(s: Pick<LogState, 'sort' | 'dir'>, column: Sort): Pick<LogState, 'sort' | 'dir'> {
  if (s.sort === column) return { sort: column, dir: s.dir === 'asc' ? 'desc' : 'asc' };
  return { sort: column, dir: column === 'symbol' ? 'asc' : 'desc' };
}

export function bulkDeleteText(count: number): { title: string; lines: string[] } {
  const noun = count === 1 ? 'trade' : 'trades';
  return {
    title: `Delete ${count} ${noun}?`,
    lines: [`This permanently deletes ${count === 1 ? 'this trade' : `these ${count} trades`} and ${count === 1 ? 'its' : 'their'} screenshots. It can't be undone.`]
  };
}

export function taggedMessage(count: number, tag: string): string {
  return `Added the tag "${tag}" to ${count} ${count === 1 ? 'trade' : 'trades'}.`;
}

export function deletedMessage(count: number): string {
  return `${count} ${count === 1 ? 'trade' : 'trades'} deleted.`;
}
