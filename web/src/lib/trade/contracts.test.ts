import { describe, expect, test } from 'vitest';
import { FUTURES_SPECS, describeOption, parseFuturesSymbol, parseOccSymbol, suggestFutures } from './contracts';

describe('futures matching', () => {
  test('ESZ6 in any case suggests the E-mini S&P at 50', () => {
    expect(suggestFutures('esz6')).toMatchObject({ root: 'ES', multiplier: 50 });
  });

  test('the micro has its own root and value: MESZ26 suggests 5', () => {
    expect(suggestFutures('MESZ26')).toMatchObject({ root: 'MES', multiplier: 5 });
  });

  test('roots with digits or month letters in them still split correctly', () => {
    expect(parseFuturesSymbol('6EH7')).toEqual({ root: '6E', month: 'H', year: '7' });
    expect(parseFuturesSymbol('ZNZ6')).toEqual({ root: 'ZN', month: 'Z', year: '6' });
    expect(parseFuturesSymbol('NGF27')).toEqual({ root: 'NG', month: 'F', year: '27' });
  });

  test('a bare root with no month still matches', () => {
    expect(suggestFutures(' nq ')).toMatchObject({ root: 'NQ', multiplier: 20 });
  });

  test('an unknown root suggests nothing', () => {
    expect(suggestFutures('ZZZ9')).toBeNull();
    expect(suggestFutures('')).toBeNull();
  });

  test('the table has the 84 contracts the database knows', () => {
    expect(FUTURES_SPECS).toHaveLength(84);
    expect(new Set(FUTURES_SPECS.map((s) => s.root)).size).toBe(84);
  });

  test('covers more than equity index: micros, metals, rates, FX, crypto, grains', () => {
    expect(suggestFutures('MCLZ6')).toMatchObject({ multiplier: 100 });
    expect(suggestFutures('SILH7')).toMatchObject({ multiplier: 1000 });
    expect(suggestFutures('10YZ6')).toMatchObject({ root: '10Y', multiplier: 1000 });
    expect(suggestFutures('M6EZ6')).toMatchObject({ root: 'M6E', multiplier: 12500 });
    expect(suggestFutures('MBTF7')).toMatchObject({ root: 'MBT', multiplier: 0.1 });
    expect(suggestFutures('1OZZ6')).toMatchObject({ root: '1OZ', multiplier: 1 });
    expect(suggestFutures('ZCH7')).toMatchObject({ root: 'ZC', multiplier: 50 });
    expect(suggestFutures('SR3H7')).toMatchObject({ root: 'SR3', multiplier: 2500 });
  });
});

describe('option matching', () => {
  const call = { underlying: 'AAPL', type: 'call', strike: 150, expiration: '2026-12-18' };

  test('parses an OCC symbol, padded or not, in any case', () => {
    expect(parseOccSymbol(' AAPL  261218C00150000 ')).toEqual(call);
    expect(parseOccSymbol('aapl261218c00150000')).toEqual(call);
  });

  test('a plain ticker is not an OCC symbol', () => {
    expect(parseOccSymbol('AAPL')).toBeNull();
  });

  test('describes a call and a put with a fractional strike', () => {
    expect(describeOption(call as never)).toBe('AAPL 150C Dec 18');
    expect(describeOption({ underlying: 'SPY', type: 'put', strike: 152.5, expiration: '2027-01-05' })).toBe('SPY 152.5P Jan 5');
  });
});

import { futuresMultiplier, normalizeFuturesSymbol, symbolPlaceholder } from './contracts';

describe('futures multiplier is set by the app', () => {
  test('nothing typed: no multiplier, no manual field', () => {
    expect(futuresMultiplier('  ')).toEqual({ kind: 'empty', multiplier: null });
  });
  test('a listed contract uses the table value and locks it', () => {
    expect(futuresMultiplier('mesz6')).toMatchObject({ kind: 'listed', multiplier: 5, spec: { root: 'MES' } });
  });
  test('an unlisted contract needs the user to type the multiplier', () => {
    expect(futuresMultiplier('QQQZZH7', '')).toEqual({ kind: 'unlisted', root: 'QQQZZ', multiplier: null });
    expect(futuresMultiplier('QQQZZH7', '7.5')).toEqual({ kind: 'unlisted', root: 'QQQZZ', multiplier: 7.5 });
    expect(futuresMultiplier('QQQZZH7', '-1')).toEqual({ kind: 'unlisted', root: 'QQQZZ', multiplier: null });
  });
  test('a typed multiplier never overrides a listed contract', () => {
    expect(futuresMultiplier('ESZ6', '999')).toMatchObject({ kind: 'listed', multiplier: 50 });
  });
});

describe('ticker placeholder per market', () => {
  test('stocks and options keep AAPL, futures and crypto get their own', () => {
    expect(symbolPlaceholder('stock')).toBe('AAPL');
    expect(symbolPlaceholder('option')).toBe('AAPL');
    expect(symbolPlaceholder('future')).toBe('ESZ6');
    expect(symbolPlaceholder('crypto')).toBe('BTC');
  });
});

describe('futures symbol clean-up', () => {
  test('strips spaces and a leading slash, and upper-cases', () => {
    expect(normalizeFuturesSymbol(' /es z6 ')).toBe('ESZ6');
  });
  test('a thinkorswim style /ESZ6 still matches the E-mini', () => {
    expect(suggestFutures('/ESZ6')).toMatchObject({ root: 'ES' });
  });
});
