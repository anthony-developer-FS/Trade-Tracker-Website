import { describe, expect, test } from 'vitest';
import { linePoints, pathD } from './dashboard-charts';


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
