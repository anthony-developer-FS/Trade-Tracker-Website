/**
 * The Trade log's sample rows: when to show them, and how real rows replace them.
 *
 * Sample rows are demo markup on the Trades page. They show only while the user has no real
 * trades and has never dismissed them. Dismissal is remembered per user in browser storage and
 * is set when real trades appear, after a save or import, or with the "Clear samples" button.
 * Totals here only add up numbers the server already computed per trade.
 */
import { formatMoney, formatPrice, formatR, type AssetClass } from './format.ts';

export type LogRow = {
  id: string;
  trade_date: string;
  status: string;
  direction: 'long' | 'short' | string;
  asset_class: AssetClass | string;
  symbol: string;
  underlying_symbol: string | null;
  option_type: 'call' | 'put' | string | null;
  strike: number | string | null;
  expiration_date: string | null;
  quantity: number | string | null;
  avg_entry_price: number | string | null;
  avg_exit_price: number | string | null;
  net_pnl: number | string | null;
  fees: number | string | null;
  r_multiple: number | string | null;
  setup_name: string | null;
  tag_names: string[] | null;
  broker_account_id: string | null;
};

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

export function shouldShowSamples(state: { realTradeCount: number; dismissed: boolean }): boolean {
  return state.realTradeCount === 0 && !state.dismissed;
}

export function createSampleMarker(storage: Storage | null, userId: string) {
  const key = `tradelab.samplesDismissed.${userId}`;
  let remembered = false;
  return {
    dismissed(): boolean {
      if (remembered) return true;
      try {
        return storage?.getItem(key) === '1';
      } catch {
        return false;
      }
    },
    dismiss(): void {
      remembered = true;
      try {
        storage?.setItem(key, '1');
      } catch {
        // private mode or storage full: remembered for this visit only
      }
    }
  };
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export type LogTotals = { count: number; netPnl: number; winRate: number | null; profitFactor: number | null; fees: number };

export function logTotals(rows: LogRow[]): LogTotals {
  let netPnl = 0, fees = 0, wins = 0, closed = 0, grossWin = 0, grossLoss = 0;
  for (const r of rows) {
    fees += num(r.fees) ?? 0;
    const pnl = num(r.net_pnl);
    if (r.status !== 'closed' || pnl === null) continue;
    closed++;
    netPnl += pnl;
    if (pnl > 0) { wins++; grossWin += pnl; } else if (pnl < 0) grossLoss -= pnl;
  }
  return {
    count: rows.length,
    netPnl: round2(netPnl),
    winRate: closed ? wins / closed : null,
    profitFactor: grossLoss > 0 ? round2(grossWin / grossLoss) : null,
    fees: round2(fees)
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function marketCounts(rows: LogRow[]): Record<'all' | AssetClass, number> {
  const counts = { all: rows.length, stock: 0, option: 0, future: 0, crypto: 0 };
  for (const r of rows) if (r.asset_class in counts && r.asset_class !== 'all') counts[r.asset_class as AssetClass]++;
  return counts;
}

const MARKETS: Record<string, string> = { stock: 'Stocks', option: 'Options', future: 'Futures', crypto: 'Crypto' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function shortDate(iso: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}` : '—';
}

function symbolLabel(r: LogRow): string {
  if (r.asset_class !== 'option') return r.symbol;
  const strike = num(r.strike);
  const type = r.option_type === 'call' ? 'C' : r.option_type === 'put' ? 'P' : '';
  return [r.underlying_symbol || r.symbol, strike !== null ? `${strike}${type}` : type, r.expiration_date ? shortDate(r.expiration_date) : '']
    .filter(Boolean).join(' ');
}

export function logRowView(r: LogRow) {
  const asset = (r.asset_class in MARKETS ? r.asset_class : 'stock') as AssetClass;
  const pnl = num(r.net_pnl);
  const qty = num(r.quantity);
  const date = String(r.trade_date ?? '').slice(0, 10);
  return {
    id: r.id,
    date,
    dateLabel: shortDate(date),
    symbol: symbolLabel(r),
    market: MARKETS[asset],
    direction: r.direction === 'short' ? 'Short' : 'Long',
    directionClass: r.direction === 'short' ? 'side--short' : 'side--long',
    quantity: qty === null ? '—' : qty.toLocaleString('en-US'),
    entry: formatPrice(num(r.avg_entry_price), asset),
    exit: formatPrice(num(r.avg_exit_price), asset),
    pnl: formatMoney(pnl),
    pnlClass: pnl === null || pnl === 0 ? '' : pnl > 0 ? 'text-gain' : 'text-loss',
    r: formatR(num(r.r_multiple)),
    setup: r.setup_name || '—',
    tags: r.tag_names ?? [],
    status: r.status === 'open' ? 'Open' : 'Closed',
    open: r.status === 'open'
  };
}
