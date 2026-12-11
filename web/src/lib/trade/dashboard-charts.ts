/** Geometry for the Dashboard's charts. Pure, so it is tested without a browser. */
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
