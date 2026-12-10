import { describe, expect, test, vi } from 'vitest';
import { createDashboardApi } from './dashboard-core';
import type { Api } from './http';

describe('getDashboard', () => {
  test('asks for the period, leaves out unset filters and never uses +', async () => {
    const request = vi.fn(async () => ({ has_trades: true }));
    const api = { connected: true, request } as unknown as Api;
    await createDashboardApi(api).getDashboard({ time_zone: 'America/Phoenix', from: '2026-12-04', to: '2026-12-10', market: 'stock' });
    expect(request).toHaveBeenCalledWith('GET', '/dashboard?time_zone=America%2FPhoenix&from=2026-12-04&to=2026-12-10&market=stock', { signal: undefined });
  });

  test('returns null and sends nothing without an API URL', async () => {
    const request = vi.fn();
    const api = { connected: false, request } as unknown as Api;
    expect(await createDashboardApi(api).getDashboard({ time_zone: 'UTC' })).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });
});
