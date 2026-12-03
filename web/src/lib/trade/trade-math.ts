/**
 * Live P&L preview for the Add Trade page.
 *
 * This mirrors recalculate_trade() in supabase/migrations/20261025000400_business_logic.sql.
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
  const rounded = Math.round(Math.abs(value) * factor + Number.EPSILON * factor) / factor;
  return value < 0 ? -rounded : rounded;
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

  const entry = openQty > 0 ? openValue / openQty : null;
  const exit = closeQty > 0 ? closeValue / closeQty : null;
  const gross =
    entry !== null && exit !== null ? Math.min(openQty, closeQty) * (exit - entry) * input.multiplier * sign : 0;
  const net = gross - fees;

  return {
    quantity: openQty,
    avgEntry: entry === null ? null : round(entry, 8),
    avgExit: exit === null ? null : round(exit, 8),
    gross: round(gross, 4),
    fees: round(fees, 4),
    net: round(net, 4),
    status: openQty > 0 && closeQty >= openQty ? 'closed' : 'open',
    rMultiple: input.plannedRisk && input.plannedRisk > 0 ? round(net / input.plannedRisk, 4) : null,
    holdMinutes: Number.isFinite(first) ? (last - first) / 60000 : null,
    closeExceedsOpen: closeQty > openQty
  };
}
