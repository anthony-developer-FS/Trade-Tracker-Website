/**
 * Add Trade form checks. Each message names the field by the label the page shows
 * for the chosen market, so the user can find what the message points to.
 * Form usability only (required, numeric, above zero); trading rules live on the server.
 */
export type Market = 'stock' | 'option' | 'future' | 'crypto';
export type FieldKey = 'symbol' | 'strike' | 'expiration' | 'multiplier' | 'executed_at' | 'quantity' | 'price' | 'fees' | 'stop' | 'target' | 'planned_risk';

export interface FormProblem {
  field: FieldKey;
  /** Index of the fill the problem belongs to; absent for trade-level fields. */
  fill?: number;
  message: string;
}

export interface TradeFormInput {
  market: Market;
  symbol: string;
  strike: number | null;
  expiration: string;
  /** Futures only: the contract is unlisted and no multiplier was typed. */
  multiplierMissing: boolean;
  fills: { executed_at: string; quantity: number | null; price: number | null; fees: number }[];
  plannedRisk: number | null;
  stopPrice: number | null;
  targetPrice: number | null;
}

/** Keep in step with the labels in routes/(app)/app/add-trade/+page.svelte. */
const LABELS: Record<Market, { symbol: string; quantity: string; price: string; stop: string; target: string }> = {
  stock: { symbol: 'Ticker', quantity: 'Shares', price: 'Price', stop: 'Stop price', target: 'Target price' },
  option: { symbol: 'Underlying', quantity: 'Contracts', price: 'Premium', stop: 'Stop premium', target: 'Target premium' },
  future: { symbol: 'Contract', quantity: 'Contracts', price: 'Price', stop: 'Stop price', target: 'Target price' },
  crypto: { symbol: 'Asset or pair', quantity: 'Amount', price: 'Price', stop: 'Stop price', target: 'Target price' }
};

export function fieldLabels(market: Market) {
  return LABELS[market];
}

export function checkTradeForm(f: TradeFormInput): FormProblem[] {
  const L = LABELS[f.market];
  const out: FormProblem[] = [];
  const add = (field: FieldKey, message: string, fill?: number) =>
    out.push(fill === undefined ? { field, message } : { field, fill, message });

  if (!f.symbol) add('symbol', `${L.symbol} is required.`);

  if (f.market === 'option') {
    if (f.strike === null || Number.isNaN(f.strike) || !(f.strike > 0)) add('strike', 'Strike must be above 0.');
    if (!f.expiration) add('expiration', 'Expiration is required.');
  }
  if (f.market === 'future' && f.symbol && f.multiplierMissing) add('multiplier', 'Multiplier must be above 0.');

  f.fills.forEach((fill, i) => {
    const p = `Fill ${i + 1}: `;
    if (!fill.executed_at) add('executed_at', `${p}Date and time is required.`, i);
    if (fill.quantity === null || !(fill.quantity > 0)) add('quantity', `${p}${L.quantity} must be above 0.`, i);
    if (fill.price === null || !(fill.price >= 0)) add('price', `${p}${L.price} must be 0 or more.`, i);
    if (Number.isNaN(fill.fees)) add('fees', `${p}Fees must be a number.`, i);
  });

  if (Number.isNaN(f.stopPrice)) add('stop', `${L.stop} must be a number.`);
  if (Number.isNaN(f.targetPrice)) add('target', `${L.target} must be a number.`);
  if (f.plannedRisk !== null && !(f.plannedRisk > 0)) add('planned_risk', 'Planned risk must be above 0 (or leave it empty).');
  return out;
}
