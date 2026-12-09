/**
 * Import rows that have no quantity or price. They can still be imported (as open
 * trades flagged "needs details") when the user agrees; the rules are here, pure and tested.
 * Matches the server: a row with no quantity needs a readable buy or sell (TradeLab-Backend,
 * POST /imports, `incomplete` and `missing`).
 */
import { readSide } from './broker-side';

export type MissingPart = 'quantity' | 'price';

export type MissingDetails = {
  /** Which of quantity and price the sheet has no value for. */
  missing: MissingPart[];
  /** Set when the row can't be imported even as incomplete, in plain words. */
  problem: string | null;
};

export function missingDetails(input: { quantity: string; price: string; side: string }): MissingDetails {
  const missing: MissingPart[] = [];
  if (input.quantity.trim() === '') missing.push('quantity');
  if (input.price.trim() === '') missing.push('price');
  let problem: string | null = null;
  if (missing.includes('quantity')) {
    const side = readSide(input.side);
    if (side !== 'buy' && side !== 'sell') problem = 'Quantity is empty and there is no buy or sell to go with it';
  }
  return { missing, problem };
}
