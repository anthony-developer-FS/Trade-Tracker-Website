import { describe, expect, test } from 'vitest';
import { linePoints, monthGrid, pathD, shiftMonth } from './dashboard-charts';

const row = (date: string, net: number) => ({
  date, trade_count: 1, winners: 1, losers: 0, net_pnl: net, cumulative_net_pnl: net, drawdown: 0, drawdown_pct: null
});

describe('monthGrid', () => {
  test('December 2026 starts on a Tuesday and has five weeks', () => {
    const g = monthGrid('2026-12', []);
    expect(g.label).toBe('December 2026');
    expect(g.weeks).toHaveLength(5);
    expect(g.weeks[0][0]).toBeNull();
    expect(g.weeks[0][1]).toBeNull();
    expect(g.weeks[0][2]?.date).toBe('2026-12-01');
    expect(g.weeks.flat().filter(Boolean)).toHaveLength(31);
  });
  test('February 2026 has 28 days', () => {
    expect(monthGrid('2026-02', []).weeks.flat().filter(Boolean)).toHaveLength(28);
  });
  test('a daily row lands on its day', () => {
    const g = monthGrid('2026-12', [row('2026-12-03', 40)]);
    const cell = g.weeks.flat().find((c) => c?.date === '2026-12-03');
    expect(cell?.row?.net_pnl).toBe(40);
    expect(g.weeks.flat().find((c) => c?.date === '2026-12-04')?.row).toBeNull();
  });
  test('shiftMonth crosses years', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });
});

describe('line geometry', () => {
  test('a flat series is drawn in the middle', () => {
    expect(linePoints([5, 5, 5], 100, 50, 5).map((p) => p.y)).toEqual([25, 25, 25]);
  });
  test('x spans the padded width and nothing gives nothing', () => {
    const pts = linePoints([1, 2, 3], 100, 50, 5);
    expect(pts[0].x).toBe(5);
    expect(pts[2].x).toBe(95);
    expect(linePoints([], 100, 50, 5)).toEqual([]);
    expect(pathD([])).toBe('');
  });
  test('higher values are drawn higher (smaller y)', () => {
    const pts = linePoints([0, 10], 100, 50, 5);
    expect(pts[1].y).toBeLessThan(pts[0].y);
    expect(pathD(pts)).toMatch(/^M 5 45 L 95 5$/);
  });
  test('a single value sits in the middle horizontally', () => {
    expect(linePoints([3], 100, 50, 5)[0].x).toBe(50);
  });
});
