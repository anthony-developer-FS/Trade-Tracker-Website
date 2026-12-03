import { describe, expect, test } from 'vitest';
import { formatHold, formatMoney, formatPrice, formatR } from './format';

describe('formatMoney', () => {
  test('always shows the sign, except for zero', () => {
    expect(formatMoney(1375)).toBe('+$1,375.00');
    expect(formatMoney(-170)).toBe('-$170.00');
    expect(formatMoney(98.5)).toBe('+$98.50');
    expect(formatMoney(0)).toBe('$0.00');
  });
  test('shows an empty value as a dash', () => {
    expect(formatMoney(null)).toBe('—');
  });
});

describe('formatPrice', () => {
  test('precision depends on the market', () => {
    expect(formatPrice(100, 'stock')).toBe('$100.00');
    expect(formatPrice(0.1234, 'stock')).toBe('$0.1234');
    expect(formatPrice(6000.25, 'future')).toBe('$6,000.25');
    expect(formatPrice(65000.123456789, 'crypto')).toBe('$65,000.12345679');
  });
  test('shows an empty value as a dash', () => {
    expect(formatPrice(null, 'stock')).toBe('—');
  });
});

describe('formatR', () => {
  test('two decimals with an R', () => {
    expect(formatR(2.75)).toBe('2.75R');
    expect(formatR(-0.5)).toBe('-0.50R');
    expect(formatR(null)).toBe('—');
  });
});

describe('formatHold', () => {
  test('minutes, hours and days', () => {
    expect(formatHold(0)).toBe('0m');
    expect(formatHold(45)).toBe('45m');
    expect(formatHold(72)).toBe('1h 12m');
    expect(formatHold(1500)).toBe('1d 1h');
    expect(formatHold(null)).toBe('—');
  });
});
