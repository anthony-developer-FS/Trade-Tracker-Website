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
