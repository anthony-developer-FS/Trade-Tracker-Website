import { describe, expect, test } from 'vitest';
import { canPairSelection, pairErrorText, previewLines } from './pairing';

describe('canPairSelection', () => {
  test('needs at least two trades', () => {
    expect(canPairSelection(['a'])).toBe(false);
    expect(canPairSelection(['a', 'b'])).toBe(true);
  });
  test('stops at the server limit of 100', () => {
    expect(canPairSelection(Array.from({ length: 101 }, (_, i) => String(i)))).toBe(false);
  });
});

describe('previewLines', () => {
  const base = { status: 'preview', can_pair: true, bought: 100, sold: 100, matched: 100, remaining_open_quantity: 0, remaining_open_side: null, pnl: 125.5 } as const;

  test('balanced: closed trade and P&L', () => {
    const v = previewLines({ ...base });
    expect(v.canPair).toBe(true);
    expect(v.balanced).toBe(true);
    expect(v.lines).toEqual(['Bought 100, sold 100.', 'They become one closed trade with a P&L of +$125.50.']);
  });

  test('unbalanced: says what stays open, in the opposite words', () => {
    const v = previewLines({ ...base, bought: 100, sold: 90, matched: 90, remaining_open_quantity: 10, remaining_open_side: 'buy', pnl: -20 });
    expect(v.balanced).toBe(false);
    expect(v.lines).toEqual(['Bought 100, sold 90.', '90 close as one trade with a P&L of -$20.00.', '10 bought shares stay open as their own trade.']);
  });

  test('cannot pair: the server message is shown', () => {
    const v = previewLines({ status: 'preview', can_pair: false, error: 'mixed_instruments', message: 'These are different instruments.' });
    expect(v).toEqual({ canPair: false, balanced: false, lines: ['These are different instruments.'] });
  });
});

describe('pairErrorText', () => {
  test('known codes read plainly', () => {
    expect(pairErrorText('incomplete_trades', 'x')).toMatch(/quantity or price/i);
    expect(pairErrorText('already_paired', 'x')).toMatch(/unpair/i);
  });
  test('unknown codes fall back to the message', () => {
    expect(pairErrorText('weird', 'Server said so')).toBe('Server said so');
  });
});
