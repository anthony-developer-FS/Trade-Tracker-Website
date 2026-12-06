import { describe, expect, test, vi } from 'vitest';
import { createSetupsApi } from './setups-core';
import type { Api } from './http';

describe('listSetups', () => {
  test('unwraps { setups }', async () => {
    const request = vi.fn(async () => ({ setups: [{ id: 's1', name: 'Breakout' }] }));
    const api = { connected: true, request } as unknown as Api;
    expect(await createSetupsApi(api).listSetups()).toEqual([{ id: 's1', name: 'Breakout' }]);
    expect(request).toHaveBeenCalledWith('GET', '/setups');
  });

  test('is empty without an API URL', async () => {
    const api = { connected: false, request: vi.fn() } as unknown as Api;
    expect(await createSetupsApi(api).listSetups()).toEqual([]);
    expect(api.request).not.toHaveBeenCalled();
  });
});
