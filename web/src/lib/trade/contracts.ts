/**
 * Contract matching for the Add Trade page: what a futures or option symbol means.
 * The futures table is a client copy of public.futures_specs, used only to SUGGEST
 * a multiplier. The user always chooses the final value. Keep it in step with
 * TradeLab-Backend supabase/migrations/20261025000100_foundation.sql.
 */

export type FuturesSpec = { root: string; name: string; multiplier: number };

export const FUTURES_SPECS: FuturesSpec[] = [
  { root: 'ES', name: 'E-mini S&P 500', multiplier: 50 },
  { root: 'MES', name: 'Micro E-mini S&P 500', multiplier: 5 },
  { root: 'NQ', name: 'E-mini Nasdaq-100', multiplier: 20 },
  { root: 'MNQ', name: 'Micro E-mini Nasdaq-100', multiplier: 2 },
  { root: 'YM', name: 'E-mini Dow', multiplier: 5 },
  { root: 'MYM', name: 'Micro E-mini Dow', multiplier: 0.5 },
  { root: 'RTY', name: 'E-mini Russell 2000', multiplier: 50 },
  { root: 'M2K', name: 'Micro E-mini Russell 2000', multiplier: 5 },
  { root: 'CL', name: 'Crude Oil', multiplier: 1000 },
  { root: 'MCL', name: 'Micro Crude Oil', multiplier: 100 },
  { root: 'NG', name: 'Natural Gas', multiplier: 10000 },
  { root: 'GC', name: 'Gold', multiplier: 100 },
  { root: 'MGC', name: 'Micro Gold', multiplier: 10 },
  { root: 'SI', name: 'Silver', multiplier: 5000 },
  { root: 'ZB', name: '30-Year T-Bond', multiplier: 1000 },
  { root: 'ZN', name: '10-Year T-Note', multiplier: 1000 },
  { root: '6E', name: 'Euro FX', multiplier: 125000 }
];

/** Futures symbols as typed: ' /es z6 ' -> 'ESZ6' (spaces and a leading slash, as thinkorswim writes it, are dropped). */
export function normalizeFuturesSymbol(symbol: string): string {
  return symbol.replace(/\s+/g, '').replace(/^\//, '').toUpperCase();
}

const clean = normalizeFuturesSymbol;

// ESZ6 / ESZ26 -> ES + month code + 1 or 2 digit year. Same rule as get_or_create_instrument().
export function parseFuturesSymbol(symbol: string): { root: string; month: string | null; year: string | null } | null {
  const s = clean(symbol);
  if (!s) return null;
  const m = /^([A-Z0-9]+?)([FGHJKMNQUVXZ])([0-9]{1,2})$/.exec(s);
  return m ? { root: m[1], month: m[2], year: m[3] } : { root: s, month: null, year: null };
}

export function suggestFutures(symbol: string): FuturesSpec | null {
  const parsed = parseFuturesSymbol(symbol);
  if (!parsed) return null;
  return FUTURES_SPECS.find((spec) => spec.root === parsed.root) ?? null;
}

export type OptionContract = {
  underlying: string;
  type: 'call' | 'put';
  strike: number;
  /** YYYY-MM-DD */
  expiration: string;
};

export function parseOccSymbol(symbol: string): OptionContract | null {
  const m = /^([A-Z0-9.]{1,6}) *([0-9]{6})([CP])([0-9]{8})$/.exec(symbol.trim().toUpperCase());
  if (!m) return null;
  const [, underlying, date, cp, strike] = m;
  return {
    underlying,
    type: cp === 'C' ? 'call' : 'put',
    strike: Number(strike) / 1000,
    expiration: `20${date.slice(0, 2)}-${date.slice(2, 4)}-${date.slice(4, 6)}`
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// AAPL 150C Dec 18. Works on the date text so the time zone cannot shift the day.
export function describeOption(o: OptionContract): string {
  const [, month, day] = o.expiration.split('-').map(Number);
  return `${o.underlying} ${o.strike}${o.type === 'call' ? 'C' : 'P'} ${MONTHS[month - 1]} ${day}`;
}
