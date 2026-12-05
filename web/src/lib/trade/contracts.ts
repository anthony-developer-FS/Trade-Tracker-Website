/**
 * Contract matching for the Add Trade page: what a futures or option symbol means.
 * The futures table is a client copy of public.futures_specs. For a listed contract
 * the app sets the multiplier and the user cannot change it; the user types one only
 * for a root missing from the table. Keep it in step with TradeLab-Backend
 * supabase/migrations/20261205000200_more_futures_specs.sql.
 * Multipliers are dollars per 1.0 point of the quoted price (grains, meats and most
 * softs are quoted in cents, so ZC is $50 per cent).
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
  { root: 'EMD', name: 'E-mini S&P MidCap 400', multiplier: 100 },
  { root: 'NKD', name: 'Nikkei 225 (USD)', multiplier: 5 },
  { root: 'VX', name: 'Cboe VIX', multiplier: 1000 },
  { root: 'VXM', name: 'Mini Cboe VIX', multiplier: 100 },
  { root: 'CL', name: 'Crude Oil', multiplier: 1000 },
  { root: 'MCL', name: 'Micro Crude Oil', multiplier: 100 },
  { root: 'QM', name: 'E-mini Crude Oil', multiplier: 500 },
  { root: 'BZ', name: 'Brent Crude Oil', multiplier: 1000 },
  { root: 'NG', name: 'Natural Gas', multiplier: 10000 },
  { root: 'QG', name: 'E-mini Natural Gas', multiplier: 2500 },
  { root: 'MNG', name: 'Micro Henry Hub Natural Gas', multiplier: 1000 },
  { root: 'RB', name: 'RBOB Gasoline', multiplier: 42000 },
  { root: 'HO', name: 'NY Harbor ULSD (Heating Oil)', multiplier: 42000 },
  { root: 'GC', name: 'Gold', multiplier: 100 },
  { root: 'MGC', name: 'Micro Gold', multiplier: 10 },
  { root: 'QO', name: 'E-mini Gold', multiplier: 50 },
  { root: '1OZ', name: '1-Ounce Gold', multiplier: 1 },
  { root: 'SI', name: 'Silver', multiplier: 5000 },
  { root: 'SIL', name: 'Micro Silver', multiplier: 1000 },
  { root: 'QI', name: 'E-mini Silver', multiplier: 2500 },
  { root: 'HG', name: 'Copper', multiplier: 25000 },
  { root: 'MHG', name: 'Micro Copper', multiplier: 2500 },
  { root: 'PL', name: 'Platinum', multiplier: 50 },
  { root: 'PA', name: 'Palladium', multiplier: 100 },
  { root: 'ZT', name: '2-Year T-Note', multiplier: 2000 },
  { root: 'ZF', name: '5-Year T-Note', multiplier: 1000 },
  { root: 'ZN', name: '10-Year T-Note', multiplier: 1000 },
  { root: 'TN', name: 'Ultra 10-Year T-Note', multiplier: 1000 },
  { root: 'ZB', name: '30-Year T-Bond', multiplier: 1000 },
  { root: 'UB', name: 'Ultra T-Bond', multiplier: 1000 },
  { root: '2YY', name: 'Micro 2-Year Yield', multiplier: 1000 },
  { root: '5YY', name: 'Micro 5-Year Yield', multiplier: 1000 },
  { root: '10Y', name: 'Micro 10-Year Yield', multiplier: 1000 },
  { root: '30Y', name: 'Micro 30-Year Yield', multiplier: 1000 },
  { root: 'SR3', name: 'Three-Month SOFR', multiplier: 2500 },
  { root: 'ZQ', name: '30-Day Fed Funds', multiplier: 4167 },
  { root: '6E', name: 'Euro FX', multiplier: 125000 },
  { root: 'M6E', name: 'Micro Euro FX', multiplier: 12500 },
  { root: 'E7', name: 'E-mini Euro FX', multiplier: 62500 },
  { root: '6B', name: 'British Pound', multiplier: 62500 },
  { root: 'M6B', name: 'Micro British Pound', multiplier: 6250 },
  { root: '6J', name: 'Japanese Yen', multiplier: 12500000 },
  { root: '6A', name: 'Australian Dollar', multiplier: 100000 },
  { root: 'M6A', name: 'Micro Australian Dollar', multiplier: 10000 },
  { root: '6C', name: 'Canadian Dollar', multiplier: 100000 },
  { root: '6S', name: 'Swiss Franc', multiplier: 125000 },
  { root: '6N', name: 'New Zealand Dollar', multiplier: 100000 },
  { root: '6M', name: 'Mexican Peso', multiplier: 500000 },
  { root: 'DX', name: 'US Dollar Index', multiplier: 1000 },
  { root: 'BTC', name: 'Bitcoin', multiplier: 5 },
  { root: 'MBT', name: 'Micro Bitcoin', multiplier: 0.1 },
  { root: 'ETH', name: 'Ether', multiplier: 50 },
  { root: 'MET', name: 'Micro Ether', multiplier: 0.1 },
  { root: 'SOL', name: 'Solana', multiplier: 500 },
  { root: 'MSL', name: 'Micro Solana', multiplier: 25 },
  { root: 'XRP', name: 'XRP', multiplier: 50000 },
  { root: 'MXP', name: 'Micro XRP', multiplier: 2500 },
  { root: 'ZC', name: 'Corn (cents per bushel)', multiplier: 50 },
  { root: 'XC', name: 'Mini Corn (cents per bushel)', multiplier: 10 },
  { root: 'ZS', name: 'Soybeans (cents per bushel)', multiplier: 50 },
  { root: 'XK', name: 'Mini Soybeans (cents per bushel)', multiplier: 10 },
  { root: 'ZW', name: 'Chicago Wheat (cents per bushel)', multiplier: 50 },
  { root: 'XW', name: 'Mini Wheat (cents per bushel)', multiplier: 10 },
  { root: 'KE', name: 'KC HRW Wheat (cents per bushel)', multiplier: 50 },
  { root: 'ZO', name: 'Oats (cents per bushel)', multiplier: 50 },
  { root: 'ZM', name: 'Soybean Meal', multiplier: 100 },
  { root: 'ZL', name: 'Soybean Oil (cents per lb)', multiplier: 600 },
  { root: 'ZR', name: 'Rough Rice', multiplier: 2000 },
  { root: 'LE', name: 'Live Cattle (cents per lb)', multiplier: 400 },
  { root: 'GF', name: 'Feeder Cattle (cents per lb)', multiplier: 500 },
  { root: 'HE', name: 'Lean Hogs (cents per lb)', multiplier: 400 },
  { root: 'KC', name: 'Coffee (cents per lb)', multiplier: 375 },
  { root: 'SB', name: 'Sugar No. 11 (cents per lb)', multiplier: 1120 },
  { root: 'CC', name: 'Cocoa', multiplier: 10 },
  { root: 'CT', name: 'Cotton (cents per lb)', multiplier: 500 },
  { root: 'OJ', name: 'Orange Juice (cents per lb)', multiplier: 150 }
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

export type FuturesMultiplier =
  | { kind: 'empty'; multiplier: null }
  | { kind: 'listed'; spec: FuturesSpec; multiplier: number }
  | { kind: 'unlisted'; root: string; multiplier: number | null };

/**
 * The multiplier a futures trade is saved with. A listed contract always uses the
 * table value (what the user typed is ignored); an unlisted one uses the user's,
 * when it is a number above 0.
 */
export function futuresMultiplier(symbol: string, typed = ''): FuturesMultiplier {
  const parsed = parseFuturesSymbol(symbol);
  if (!parsed) return { kind: 'empty', multiplier: null };
  const spec = FUTURES_SPECS.find((s) => s.root === parsed.root);
  if (spec) return { kind: 'listed', spec, multiplier: spec.multiplier };
  const n = typed.trim() === '' ? NaN : Number(typed);
  return { kind: 'unlisted', root: parsed.root, multiplier: Number.isFinite(n) && n > 0 ? n : null };
}

const PLACEHOLDERS: Record<string, string> = { stock: 'AAPL', option: 'AAPL', future: 'ESZ6', crypto: 'BTC' };

/** Example symbol for the ticker field, per market. */
export function symbolPlaceholder(market: string): string {
  return PLACEHOLDERS[market] ?? 'AAPL';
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
