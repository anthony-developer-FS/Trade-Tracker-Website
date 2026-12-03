import { describe, expect, test } from 'vitest';
import cases from './fixtures/trade-math-cases.json';
import { summarizeTrade, type TradeInput } from './trade-math';

describe('summarizeTrade matches the server calculation', () => {
  for (const c of cases) {
    test(c.name, () => {
      expect(summarizeTrade(c.input as TradeInput)).toMatchObject(c.expected);
    });
  }
});

describe('summarizeTrade edge cases', () => {
  const base: TradeInput = { direction: 'long', multiplier: 1, plannedRisk: null, fills: [] };

  test('no fills gives an empty open summary, not NaN', () => {
    const s = summarizeTrade(base);
    expect(s).toMatchObject({ quantity: 0, avgEntry: null, avgExit: null, gross: 0, fees: 0, net: 0, status: 'open' });
    expect(s.holdMinutes).toBeNull();
  });

  test('closeExceedsOpen is false when closing exactly what was opened', () => {
    const s = summarizeTrade({
      ...base,
      fills: [
        { side: 'buy', quantity: 5, price: 10, fees: 0, executedAt: '2026-12-01T09:30:00' },
        { side: 'sell', quantity: 5, price: 11, fees: 0, executedAt: '2026-12-01T09:40:00' }
      ]
    });
    expect(s.closeExceedsOpen).toBe(false);
  });

  test('plannedRisk of zero gives no R-multiple', () => {
    const s = summarizeTrade({
      ...base,
      plannedRisk: 0,
      fills: [{ side: 'buy', quantity: 1, price: 10, fees: 0, executedAt: '2026-12-01T09:30:00' }]
    });
    expect(s.rMultiple).toBeNull();
  });
});

import { parseFillInput } from './trade-math';

describe('fractional quantities', () => {
  test('0.1 + 0.2 bought and 0.3 sold is closed, with quantity 0.3', () => {
    const s = summarizeTrade({
      direction: 'long', multiplier: 1, plannedRisk: null,
      fills: [
        { side: 'buy', quantity: 0.1, price: 10, fees: 0, executedAt: '2026-12-01T09:30:00' },
        { side: 'buy', quantity: 0.2, price: 10, fees: 0, executedAt: '2026-12-01T09:31:00' },
        { side: 'sell', quantity: 0.3, price: 11, fees: 0, executedAt: '2026-12-01T09:32:00' }
      ]
    });
    expect(s.quantity).toBe(0.3);
    expect(s.status).toBe('closed');
    expect(s.closeExceedsOpen).toBe(false);
  });

  test('buying 0.3 and selling 0.1 then 0.2 does not warn about closing too much', () => {
    const s = summarizeTrade({
      direction: 'long', multiplier: 1, plannedRisk: null,
      fills: [
        { side: 'buy', quantity: 0.3, price: 10, fees: 0, executedAt: '2026-12-01T09:30:00' },
        { side: 'sell', quantity: 0.1, price: 11, fees: 0, executedAt: '2026-12-01T09:31:00' },
        { side: 'sell', quantity: 0.2, price: 11, fees: 0, executedAt: '2026-12-01T09:32:00' }
      ]
    });
    expect(s.closeExceedsOpen).toBe(false);
    expect(s.status).toBe('closed');
  });
});

describe('rounding and hold time', () => {
  test('rounds exact half values up like the server (7.23375 -> 7.2338)', () => {
    const s = summarizeTrade({
      direction: 'long', multiplier: 1, plannedRisk: null,
      fills: [{ side: 'buy', quantity: 1, price: 10, fees: 7.23375, executedAt: '2026-12-01T09:30:00' }]
    });
    expect(s.fees).toBe(7.2338);
  });

  test('an open trade has no hold time, like the server', () => {
    const s = summarizeTrade({
      direction: 'long', multiplier: 1, plannedRisk: null,
      fills: [{ side: 'buy', quantity: 1, price: 10, fees: 0, executedAt: '2026-12-01T09:30:00' }]
    });
    expect(s.holdMinutes).toBeNull();
  });
});

describe('parseFillInput', () => {
  const ok = { side: 'sell', quantity: '10', price: '110', fees: '', executedAt: '2026-12-01T10:30:00' };
  test('a complete fill parses, with empty fees as 0', () => {
    expect(parseFillInput(ok)).toEqual({ side: 'sell', quantity: 10, price: 110, fees: 0, executedAt: '2026-12-01T10:30:00' });
  });
  test('a fill with no price yet is incomplete, not a price of 0', () => {
    expect(parseFillInput({ ...ok, price: '' })).toBeNull();
  });
  test('non-numeric fees make the fill incomplete', () => {
    expect(parseFillInput({ ...ok, fees: 'abc' })).toBeNull();
  });
  test('zero quantity or a missing time is incomplete', () => {
    expect(parseFillInput({ ...ok, quantity: '0' })).toBeNull();
    expect(parseFillInput({ ...ok, executedAt: '' })).toBeNull();
  });
});
