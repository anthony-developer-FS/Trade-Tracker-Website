/**
 * Live P&L preview for the Add Trade page.
 *
 * This mirrors recalculate_trade() in TradeLab-Backend supabase/migrations/20261025000400_business_logic.sql.
 * It is a preview only: the numbers saved on the server always win. Both sides
 * are tested against fixtures/trade-math-cases.json, so change that file, the
 * server function and this module together.
 */

export type Fill = {
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  fees: number;
  /** Wall-clock 'YYYY-MM-DDTHH:mm:ss'. Only differences between fills are used. */
  executedAt: string;
};

export type TradeInput = {
  direction: 'long' | 'short';
  /** Dollars per 1.0 price move: 1 stocks/crypto, 100 options, the user's choice for futures. */
  multiplier: number;
  plannedRisk: number | null;
  fills: Fill[];
};

export type TradeSummary = {
  quantity: number;
  avgEntry: number | null;
  avgExit: number | null;
  gross: number;
  fees: number;
  net: number;
  status: 'open' | 'closed';
  rMultiple: number | null;
  holdMinutes: number | null;
  /** Warning only: more was closed than opened. The server ignores the extra quantity. */
  closeExceedsOpen: boolean;
};

// Postgres numeric rounds half away from zero.
function round(value: number, places: number): number {
  const factor = 10 ** places;
  // toPrecision(15) drops float noise (7.23375 * 10000 is 72337.49999999999) before rounding.
  const rounded = Math.round(Number((Math.abs(value) * factor).toPrecision(15))) / factor;
  return value < 0 ? -rounded : rounded;
}

/**
 * Reads one fill row as typed (all strings). Returns null while it is incomplete:
 * no time, quantity not above 0, no price yet, or fees that are not a number.
 * Empty fees count as 0.
 */
export function parseFillInput(raw: {
  side: string;
  quantity: string;
  price: string;
  fees: string;
  executedAt: string;
}): Fill | null {
  const num = (text: string) => (text.trim() === '' ? null : Number(text));
  const quantity = num(raw.quantity);
  const price = num(raw.price);
  const fees = num(raw.fees) ?? 0;
  if (!raw.executedAt) return null;
  if (quantity === null || !(quantity > 0)) return null;
  if (price === null || !(price >= 0)) return null;
  if (!Number.isFinite(fees)) return null;
  return { side: raw.side === 'sell' ? 'sell' : 'buy', quantity, price, fees, executedAt: raw.executedAt };
}

export function summarizeTrade(input: TradeInput): TradeSummary {
  const sign = input.direction === 'long' ? 1 : -1;
  const openSide = input.direction === 'long' ? 'buy' : 'sell';

  let openQty = 0;
  let openValue = 0;
  let closeQty = 0;
  let closeValue = 0;
  let fees = 0;
  let first = Infinity;
  let last = -Infinity;

  for (const fill of input.fills) {
    if (fill.side === openSide) {
      openQty += fill.quantity;
      openValue += fill.quantity * fill.price;
    } else {
      closeQty += fill.quantity;
      closeValue += fill.quantity * fill.price;
    }
    fees += fill.fees;
    const time = Date.parse(fill.executedAt);
    if (!Number.isNaN(time)) {
      first = Math.min(first, time);
      last = Math.max(last, time);
    }
  }

  // Sums of fractions (0.1 + 0.2) are not exact; the server uses exact decimals.
  openQty = round(openQty, 10);
  closeQty = round(closeQty, 10);

  const entry = openQty > 0 ? openValue / openQty : null;
  const exit = closeQty > 0 ? closeValue / closeQty : null;
  const gross =
    entry !== null && exit !== null ? Math.min(openQty, closeQty) * (exit - entry) * input.multiplier * sign : 0;
  const net = gross - fees;
  const closed = openQty > 0 && closeQty >= openQty;

  return {
    quantity: openQty,
    avgEntry: entry === null ? null : round(entry, 8),
    avgExit: exit === null ? null : round(exit, 8),
    gross: round(gross, 4),
    fees: round(fees, 4),
    net: round(net, 4),
    status: closed ? 'closed' : 'open',
    rMultiple: input.plannedRisk && input.plannedRisk > 0 ? round(net / input.plannedRisk, 4) : null,
    // Like the server (closed_at - opened_at): an open trade has no hold time yet.
    holdMinutes: closed && Number.isFinite(first) ? (last - first) / 60000 : null,
    closeExceedsOpen: closeQty > openQty
  };
}
