import { describe, expect, test } from 'vitest';
import type { CalendarDay, CalendarWeek } from '#lib/api/calendar-core.ts';
import { buildMonthGrid, calendarParams, monthLabel, parseCalendarFilters, shadeLevel, shiftMonth } from './calendar';

const day = (date: string, net_pnl: number, trade_count = 1): CalendarDay => ({ date, net_pnl, trade_count, winners: net_pnl > 0 ? trade_count : 0, losers: net_pnl < 0 ? trade_count : 0 });
const week = (n: number, net_pnl: number, trade_count = 1): CalendarWeek => ({ week: n, start: '', end: '', net_pnl, trade_count, winners: 0, losers: 0, trading_days: 1, win_days: 0, loss_days: 0 });

describe('buildMonthGrid', () => {
  test('December 2026 starts on a Tuesday: two blanks, 31 days, 5 week rows', () => {
    const g = buildMonthGrid('2026-12', [], []);
    expect(g.label).toBe('December 2026');
    expect(g.rows).toHaveLength(5);
    expect(g.rows[0].cells.slice(0, 3).map((c) => c?.day ?? null)).toEqual([null, null, 1]);
    expect(g.rows.flatMap((r) => r.cells).filter(Boolean)).toHaveLength(31);
  });

  test('February 2026 is exactly four full weeks', () => {
    const g = buildMonthGrid('2026-02', [], []);
    expect(g.rows).toHaveLength(4);
    expect(g.rows.flatMap((r) => r.cells).filter(Boolean)).toHaveLength(28);
  });

  test('puts day results in their cell and week totals on their row', () => {
    const g = buildMonthGrid('2026-12', [day('2026-12-03', 40)], [week(1, 40), week(2, 0, 0)]);
    expect(g.rows[0].cells[4]?.row?.net_pnl).toBe(40);
    expect(g.rows[0].total?.net_pnl).toBe(40);
    expect(g.rows[1].total?.trade_count).toBe(0);
    expect(g.rows[4].total).toBeNull();
  });

  test('shades relative to the biggest day of the month', () => {
    const g = buildMonthGrid('2026-12', [day('2026-12-01', 100), day('2026-12-02', -25), day('2026-12-03', 0)], []);
    const c = g.rows[0].cells;
    expect(c[2]?.shade).toBe(4);
    expect(c[3]?.shade).toBe(-1);
    expect(c[4]?.shade).toBe(0);
  });
});

describe('shadeLevel', () => {
  test('0 for no result or a flat day, 1 to 4 for gains, -1 to -4 for losses', () => {
    expect(shadeLevel(0, 100)).toBe(0);
    expect(shadeLevel(10, 0)).toBe(0);
    expect(shadeLevel(100, 100)).toBe(4);
    expect(shadeLevel(-100, 100)).toBe(-4);
    expect(shadeLevel(1, 100)).toBe(1);
    expect(shadeLevel(50, 100)).toBe(2);
  });
});

describe('month helpers', () => {
  test('shiftMonth crosses years', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });
  test('monthLabel', () => expect(monthLabel('2026-03')).toBe('March 2026'));
});

describe('calendar filters in the address', () => {
  const p = (q: string) => new URLSearchParams(q);
  test('default to the current month, month view, no filters', () => {
    expect(parseCalendarFilters(p(''), '2026-12-10')).toEqual({ view: 'month', month: '2026-12', year: 2026 });
  });
  test('read month, year view, market and list', () => {
    expect(parseCalendarFilters(p('view=year&year=2025&market=stock&list=abc'), '2026-12-10')).toEqual({ view: 'year', month: '2025-12', year: 2025, market: 'stock', list: 'abc' });
    expect(parseCalendarFilters(p('month=2026-03'), '2026-12-10').month).toBe('2026-03');
  });
  test('bad values fall back to today', () => {
    expect(parseCalendarFilters(p('month=nope&year=x&market=bogus&view=weird'), '2026-12-10')).toEqual({ view: 'month', month: '2026-12', year: 2026 });
  });
  test('round trips and leaves out defaults', () => {
    expect(calendarParams({ view: 'month', month: '2026-03', year: 2026, market: 'stock', list: 'abc' }, '2026-12-10').toString()).toBe('month=2026-03&market=stock&list=abc');
    expect(calendarParams({ view: 'month', month: '2026-12', year: 2026 }, '2026-12-10').toString()).toBe('');
    expect(calendarParams({ view: 'year', month: '2026-12', year: 2025 }, '2026-12-10').toString()).toBe('view=year&year=2025');
  });
});
