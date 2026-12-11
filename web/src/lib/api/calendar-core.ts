/**
 * The Calendar page's calls (backend contract: "GET /calendar", "GET /calendar/day", "GET /calendar/year").
 * Pure: takes the API client. The app's bound copy is calendar.ts.
 * Only closed trades with a P&L count; each trade sits on its close day in `time_zone`.
 */
import type { LogRow } from '#lib/trade/sample-trades.ts';
import type { Api } from './http.ts';

type Filters = {
  time_zone: string;
  /** stock | option | future | crypto; leave out for all markets. */
  market?: string;
  list_id?: string;
};

export type CalendarMonthQuery = Filters & { month: string; week_start?: 'sunday' | 'monday' };
export type CalendarDayQuery = Filters & { date: string };
export type CalendarYearQuery = Filters & { year: number };

export type DayTotals = { trade_count: number; winners: number; losers: number; net_pnl: number };
export type CalendarDay = DayTotals & { date: string };
export type PeriodTotals = DayTotals & { trading_days: number; win_days: number; loss_days: number };
export type CalendarWeek = PeriodTotals & { week: number; start: string; end: string };
export type DayMark = { date: string; net_pnl: number };

export type CalendarMonthData = {
  period: { month: string; market: string | null; list_id: string | null; week_start: string };
  days: CalendarDay[];
  weeks: CalendarWeek[];
  month: PeriodTotals & { best_day: DayMark | null; worst_day: DayMark | null };
  has_trades: boolean;
};

export type CalendarDayData = { date: string; trades: LogRow[] };

export type CalendarYearMonth = PeriodTotals & { month: number };
export type MonthMark = { month: number; net_pnl: number };
export type CalendarYearData = {
  period: { year: number; market: string | null; list_id: string | null };
  months: CalendarYearMonth[];
  year: PeriodTotals & { year: number; best_month: MonthMark | null; worst_month: MonthMark | null };
  has_trades: boolean;
};

export function createCalendarApi(api: Api) {
  const get = <T>(path: string, query: object, signal?: AbortSignal): Promise<T | null> => {
    if (!api.connected) return Promise.resolve(null);
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
    }
    return api.request<T>('GET', `${path}?${params.toString().replace(/\+/g, '%20')}`, { signal });
  };
  return {
    /** Null without an API URL (local work, previews). Rejects with an ApiError otherwise. */
    getCalendarMonth: (query: CalendarMonthQuery, signal?: AbortSignal) => get<CalendarMonthData>('/calendar', query, signal),
    getCalendarDay: (query: CalendarDayQuery, signal?: AbortSignal) => get<CalendarDayData>('/calendar/day', query, signal),
    getCalendarYear: (query: CalendarYearQuery, signal?: AbortSignal) => get<CalendarYearData>('/calendar/year', query, signal)
  };
}
