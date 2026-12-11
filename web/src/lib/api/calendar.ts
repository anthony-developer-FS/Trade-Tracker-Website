/** The app's Calendar calls, bound to the API client. Logic and docs: calendar-core.ts. */
import { api } from './connection.ts';
import { createCalendarApi } from './calendar-core.ts';

export type {
  CalendarDay,
  CalendarDayData,
  CalendarMonthData,
  CalendarWeek,
  CalendarYearData,
  CalendarYearMonth,
  PeriodTotals
} from './calendar-core.ts';

const calendar = createCalendarApi(api);

export const getCalendarMonth = calendar.getCalendarMonth;
export const getCalendarDay = calendar.getCalendarDay;
export const getCalendarYear = calendar.getCalendarYear;
