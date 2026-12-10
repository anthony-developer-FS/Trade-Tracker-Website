import { describe, expect, test } from 'vitest';
import {
  DEFAULT_STATE, bulkDeleteText, hasFilters, logStateToSearch, nextSort, pageCount, pageItems, parseLogState, rangeLabel, toApiQuery
} from './log-query';

const parse = (s: string) => parseLogState(new URLSearchParams(s));

describe('no default date', () => {
  test('an empty address has no dates and no filters, so every trade shows', () => {
    const s = parse('');
    expect(s).toEqual(DEFAULT_STATE);
    expect(s.from).toBe('');
    expect(s.to).toBe('');
    expect(hasFilters(s)).toBe(false);
    const q = toApiQuery(s);
    expect(q).not.toHaveProperty('from');
    expect(q).not.toHaveProperty('to');
    expect(Object.keys(q).sort()).toEqual(['dir', 'limit', 'offset', 'sort']);
  });
  test('a bad date is dropped rather than shown', () => {
    expect(parse('from=2026-02-31&to=nope').from).toBe('');
    expect(parse('from=2026-02-31&to=nope').to).toBe('');
  });
});

describe('address round trip', () => {
  test('defaults leave the address empty', () => {
    expect(logStateToSearch(DEFAULT_STATE)).toBe('');
  });
  test('everything set survives a round trip', () => {
    const s = {
      ...DEFAULT_STATE, q: 'nvda', listId: 'abc', setupId: 's1', status: 'open' as const, from: '2026-10-01', to: '2026-10-31',
      market: 'option' as const, sort: 'net_pnl' as const, dir: 'asc' as const, page: 3, size: 50, needsOnly: true
    };
    expect(parse(logStateToSearch(s))).toEqual(s);
  });
  test('nonsense values fall back to defaults', () => {
    expect(parse('status=zzz&market=bonds&sort=password&dir=up&page=-4&size=7')).toEqual(DEFAULT_STATE);
  });
});

describe('toApiQuery', () => {
  test('maps filters, pages and the no-list choice', () => {
    const q = toApiQuery({ ...DEFAULT_STATE, listId: '__none', market: 'future', status: 'closed', needsOnly: true, page: 3, size: 50, sort: 'symbol', dir: 'asc', q: 'es' });
    expect(q).toMatchObject({ list_id: 'none', asset_class: 'future', status: 'closed', incomplete: 'true', offset: '100', limit: '50', sort: 'symbol', dir: 'asc', q: 'es' });
  });
  test('the To day includes the whole day: it ends at the next local midnight', () => {
    const q = toApiQuery({ ...DEFAULT_STATE, from: '2026-10-01', to: '2026-10-31' });
    expect(new Date(q.from).getTime()).toBe(new Date(2026, 9, 1).getTime());
    expect(new Date(q.to).getTime()).toBe(new Date(2026, 10, 1).getTime());
  });
  test('one date alone is fine', () => {
    expect(toApiQuery({ ...DEFAULT_STATE, from: '2026-10-01' })).not.toHaveProperty('to');
    expect(toApiQuery({ ...DEFAULT_STATE, to: '2026-10-01' })).not.toHaveProperty('from');
  });
});

describe('paging helpers', () => {
  test('page count and range', () => {
    expect(pageCount(144, 25)).toBe(6);
    expect(pageCount(0, 25)).toBe(1);
    expect(rangeLabel(144, 6, 25)).toEqual({ first: 126, last: 144 });
    expect(rangeLabel(0, 1, 25)).toEqual({ first: 0, last: 0 });
  });
  test('page items show the ends and the neighbours', () => {
    expect(pageItems(1, 6)).toEqual([1, 2, null, 6]);
    expect(pageItems(3, 6)).toEqual([1, 2, 3, 4, null, 6]);
    expect(pageItems(1, 1)).toEqual([1]);
    expect(pageItems(2, 3)).toEqual([1, 2, 3]);
  });
});

describe('nextSort', () => {
  test('same column flips, a new column starts biggest or newest first (symbol A to Z)', () => {
    expect(nextSort({ sort: 'trade_date', dir: 'desc' }, 'trade_date')).toEqual({ sort: 'trade_date', dir: 'asc' });
    expect(nextSort({ sort: 'trade_date', dir: 'desc' }, 'net_pnl')).toEqual({ sort: 'net_pnl', dir: 'desc' });
    expect(nextSort({ sort: 'trade_date', dir: 'desc' }, 'symbol')).toEqual({ sort: 'symbol', dir: 'asc' });
  });
});

describe('bulk delete wording', () => {
  test('says how many and that it is permanent', () => {
    expect(bulkDeleteText(1).title).toBe('Delete 1 trade?');
    expect(bulkDeleteText(3).lines[0]).toContain('3 trades');
  });
});
