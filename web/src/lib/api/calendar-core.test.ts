import { describe, expect, test, vi } from 'vitest';
import { createCalendarApi } from './calendar-core';
import type { Api } from './http';

const make = (connected = true) => {
  const request = vi.fn(async () => ({}));
  return { request, api: createCalendarApi({ connected, request } as unknown as Api) };
};

describe('calendar api', () => {
  test('month call sends the month, zone and week start, skips unset filters and never uses +', async () => {
    const { request, api } = make();
    await api.getCalendarMonth({ month: '2026-12', time_zone: 'America/Phoenix', market: 'stock', week_start: 'sunday' });
    expect(request).toHaveBeenCalledWith('GET', '/calendar?month=2026-12&time_zone=America%2FPhoenix&market=stock&week_start=sunday', { signal: undefined });
  });

  test('day call goes to /calendar/day', async () => {
    const { request, api } = make();
    await api.getCalendarDay({ date: '2026-12-03', time_zone: 'UTC', list_id: 'abc' });
    expect(request).toHaveBeenCalledWith('GET', '/calendar/day?date=2026-12-03&time_zone=UTC&list_id=abc', { signal: undefined });
  });

  test('year call goes to /calendar/year', async () => {
    const { request, api } = make();
    await api.getCalendarYear({ year: 2026, time_zone: 'UTC' });
    expect(request).toHaveBeenCalledWith('GET', '/calendar/year?year=2026&time_zone=UTC', { signal: undefined });
  });

  test('every call returns null and sends nothing without an API URL', async () => {
    const { request, api } = make(false);
    expect(await api.getCalendarMonth({ month: '2026-12', time_zone: 'UTC' })).toBeNull();
    expect(await api.getCalendarDay({ date: '2026-12-01', time_zone: 'UTC' })).toBeNull();
    expect(await api.getCalendarYear({ year: 2026, time_zone: 'UTC' })).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });
});
