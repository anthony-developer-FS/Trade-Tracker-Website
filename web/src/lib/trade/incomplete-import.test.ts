import { describe, expect, test } from 'vitest';
import { missingDetails } from './incomplete-import';

describe('missingDetails', () => {
  test('a complete row has nothing missing', () => {
    expect(missingDetails({ quantity: '35', price: '1.2', side: 'Buy' })).toEqual({ missing: [], problem: null });
  });

  test('an empty price is missing, and importable', () => {
    expect(missingDetails({ quantity: '35', price: '', side: 'Buy' })).toEqual({ missing: ['price'], problem: null });
  });

  test('an empty quantity is importable only with a readable buy or sell', () => {
    expect(missingDetails({ quantity: '', price: '4', side: 'Sell to Close' })).toEqual({ missing: ['quantity'], problem: null });
    expect(missingDetails({ quantity: '', price: '4', side: '' }).problem).toMatch(/buy or sell/i);
    expect(missingDetails({ quantity: '', price: '4', side: 'dividend' }).problem).toMatch(/buy or sell/i);
  });

  test('both missing', () => {
    expect(missingDetails({ quantity: '', price: '', side: 'BOT' })).toEqual({ missing: ['quantity', 'price'], problem: null });
  });

  test('a price that is there is never reported missing, even when it is odd text', () => {
    expect(missingDetails({ quantity: '5', price: 'abc', side: 'Buy' }).missing).toEqual([]);
  });
});
