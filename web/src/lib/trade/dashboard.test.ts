import { describe, expect, test } from 'vitest';
import {
  customRangeError, filtersToParams, formatMoney, formatPct, formatRatio, parseFilters, periodRange, todayIn
} from './dashboard';

const today = '2026-12-10';

describe('periodRange', () => {
  test('7d is today and the six days before', () => {
    expect(periodRange('7d', today)).toEqual({ from: '2026-12-04', to: today });
  });
  test('30d, 90d, ytd and all', () => {
    expect(periodRange('30d', today)).toEqual({ from: '2026-11-11', to: today });
    expect(periodRange('90d', today)).toEqual({ from: '2026-09-12', to: today });
    expect(periodRange('ytd', today)).toEqual({ from: '2026-01-01', to: today });
    expect(periodRange('all', today)).toEqual({});
  });
});

describe('todayIn', () => {
  test('uses the date in the given zone', () => {
    const now = new Date('2026-12-10T02:00:00Z');
    expect(todayIn('America/Phoenix', now)).toBe('2026-12-09');
    expect(todayIn('UTC', now)).toBe('2026-12-10');
  });
});

describe('filters in the URL', () => {
  test('default is 7d with nothing else', () => {
    expect(parseFilters(new URLSearchParams(''), today)).toEqual({ period: '7d' });
  });
  test('bad values fall back to the defaults', () => {
    expect(parseFilters(new URLSearchParams('period=zzz&market=bonds'), today)).toEqual({ period: '7d' });
  });
  test('round trip, leaving out the default period', () => {
    expect(filtersToParams({ period: '7d' }).toString()).toBe('');
    const f = { period: '30d' as const, market: 'stock', list: 'abc' };
    expect(parseFilters(filtersToParams(f), today)).toEqual(f);
  });
  test('custom keeps its dates', () => {
    const f = { period: 'custom' as const, from: '2026-11-01', to: '2026-11-15' };
    expect(parseFilters(filtersToParams(f), today)).toEqual(f);
  });
});

describe('customRangeError', () => {
  test('needs both dates in order', () => {
    expect(customRangeError(undefined, '2026-12-01')).toBe('Pick both dates.');
    expect(customRangeError('2026-12-10', '2026-12-01')).toBe('The start date must not be after the end date.');
    expect(customRangeError('2026-12-01', '2026-12-10')).toBeNull();
  });
});

describe('formatting', () => {
  test('money shows a sign and falls back to a dash', () => {
    expect(formatMoney(-12.5)).toBe('-$12.50');
    expect(formatMoney(1200)).toBe('+$1,200.00');
    expect(formatMoney(0)).toBe('$0.00');
    expect(formatMoney(null)).toBe('–');
  });
  test('percent and ratio', () => {
    expect(formatPct(0.5)).toBe('50%');
    expect(formatPct(null)).toBe('–');
    expect(formatRatio(1.234)).toBe('1.23');
    expect(formatRatio(Infinity)).toBe('–');
    expect(formatRatio(null)).toBe('–');
  });
});
