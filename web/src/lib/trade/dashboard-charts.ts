/** Geometry for the Dashboard's charts and calendar. Pure, so it is tested without a browser. */
import type { DailyRow } from '#lib/api/dashboard-core.ts';

export type Point = { x: number; y: number };

/** One point per value, spaced evenly inside the padding. A flat series sits in the middle; a lone value sits in the middle horizontally. */
export function linePoints(values: number[], width: number, height: number, pad: number, domain?: [number, number]): Point[] {
  if (!values.length) return [];
  const lo = domain ? domain[0] : Math.min(...values);
  const hi = domain ? domain[1] : Math.max(...values);
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  return values.map((value, i) => ({
    x: values.length === 1 ? width / 2 : pad + (innerW * i) / (values.length - 1),
    y: hi === lo ? height / 2 : pad + innerH * (1 - (value - lo) / (hi - lo))
  }));
}

export function pathD(points: Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${round(p.x)} ${round(p.y)}`).join(' ');
}

const round = (n: number) => Math.round(n * 100) / 100;

export type CalendarCell = { date: string; day: number; row: DailyRow | null };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A month as weeks that start on Sunday. `month` is YYYY-MM; blanks are null. */
export function monthGrid(month: string, daily: DailyRow[]): { label: string; weeks: (CalendarCell | null)[][] } {
  const [year, mon] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, mon - 1, 1));
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const byDate = new Map(daily.map((r) => [r.date, r]));
  const cells: (CalendarCell | null)[] = Array(first.getUTCDay()).fill(null);
  for (let day = 1; day <= days; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    cells.push({ date, day, row: byDate.get(date) ?? null });
  }
  while (cells.length % 7) cells.push(null);
  const weeks: (CalendarCell | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return { label: `${MONTHS[mon - 1]} ${year}`, weeks };
}

export function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
