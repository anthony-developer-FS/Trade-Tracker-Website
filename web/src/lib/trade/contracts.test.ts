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

  test('the table has the 17 contracts the database knows', () => {
    expect(FUTURES_SPECS).toHaveLength(17);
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

import { normalizeFuturesSymbol } from './contracts';

describe('futures symbol clean-up', () => {
  test('strips spaces and a leading slash, and upper-cases', () => {
    expect(normalizeFuturesSymbol(' /es z6 ')).toBe('ESZ6');
  });
  test('a thinkorswim style /ESZ6 still matches the E-mini', () => {
    expect(suggestFutures('/ESZ6')).toMatchObject({ root: 'ES' });
  });
});
