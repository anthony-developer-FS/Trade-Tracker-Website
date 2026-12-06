import { describe, expect, it } from 'vitest';
import { fieldLabels, checkTradeForm, type TradeFormInput } from './form-errors.ts';

function input(over: Partial<TradeFormInput> = {}): TradeFormInput {
  return {
    market: 'stock',
    symbol: 'AAPL',
    strike: null,
    expiration: '2026-12-18',
    multiplierMissing: false,
    fills: [
      { executed_at: '2026-12-05T10:00:00', quantity: 10, price: 5, fees: 0 },
      { executed_at: '2026-12-05T11:00:00', quantity: 10, price: 6, fees: 0 }
    ],
    plannedRisk: null,
    stopPrice: null,
    targetPrice: null,
    ...over
  };
}

describe('fieldLabels', () => {
  it('matches the labels the form shows for each market', () => {
    expect(fieldLabels('stock')).toMatchObject({ symbol: 'Ticker', quantity: 'Shares', price: 'Price', stop: 'Stop price', target: 'Target price' });
    expect(fieldLabels('option')).toMatchObject({ symbol: 'Underlying', quantity: 'Contracts', price: 'Premium', stop: 'Stop premium', target: 'Target premium' });
    expect(fieldLabels('future')).toMatchObject({ symbol: 'Contract', quantity: 'Contracts', price: 'Price' });
    expect(fieldLabels('crypto')).toMatchObject({ symbol: 'Asset or pair', quantity: 'Amount', price: 'Price' });
  });
});

describe('checkTradeForm', () => {
  it('accepts a good trade', () => {
    expect(checkTradeForm(input())).toEqual([]);
  });

  it('names each empty field with its on-screen label, per market', () => {
    const empty = { symbol: '', fills: [{ executed_at: '', quantity: null, price: null, fees: 0 }] };
    const msgs = (m: TradeFormInput['market']) => checkTradeForm(input({ market: m, ...empty, strike: null, expiration: '' })).map((p) => p.message);
    expect(msgs('stock')).toEqual([
      'Ticker is required.',
      'Fill 1: Date and time is required.',
      'Fill 1: Shares must be above 0.',
      'Fill 1: Price must be 0 or more.'
    ]);
    expect(msgs('option')).toContain('Underlying is required.');
    expect(msgs('option')).toContain('Strike must be above 0.');
    expect(msgs('option')).toContain('Expiration is required.');
    expect(msgs('option')).toContain('Fill 1: Contracts must be above 0.');
    expect(msgs('option')).toContain('Fill 1: Premium must be 0 or more.');
    expect(msgs('future')).toContain('Contract is required.');
    expect(msgs('crypto')).toContain('Asset or pair is required.');
    expect(msgs('crypto')).toContain('Fill 1: Amount must be above 0.');
  });

  it('flags a negative price and a zero quantity on the right fill and field', () => {
    const r = checkTradeForm(input({ fills: [
      { executed_at: 'x', quantity: 0, price: 5, fees: 0 },
      { executed_at: 'x', quantity: 5, price: -1, fees: 0 }
    ] }));
    expect(r).toEqual([
      { field: 'quantity', fill: 0, message: 'Fill 1: Shares must be above 0.' },
      { field: 'price', fill: 1, message: 'Fill 2: Price must be 0 or more.' }
    ]);
  });

  it('checks the futures multiplier and the optional plan fields by label', () => {
    const r = checkTradeForm(input({ market: 'future', multiplierMissing: true, plannedRisk: 0, stopPrice: NaN, targetPrice: NaN }));
    expect(r.map((p) => p.message)).toEqual([
      'Multiplier must be above 0.',
      'Stop price must be a number.',
      'Target price must be a number.',
      'Planned risk must be above 0 (or leave it empty).'
    ]);
    const o = checkTradeForm(input({ market: 'option', strike: 1, stopPrice: NaN }));
    expect(o[0].message).toBe('Stop premium must be a number.');
  });

  it('flags non-numeric fees', () => {
    const r = checkTradeForm(input({ fills: [{ executed_at: 'x', quantity: 1, price: 1, fees: NaN }] }));
    expect(r).toEqual([{ field: 'fees', fill: 0, message: 'Fill 1: Fees must be a number.' }]);
  });
});
