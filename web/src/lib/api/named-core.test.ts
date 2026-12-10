import { describe, expect, test, vi } from 'vitest';
import { createHelperApi } from './named-core';
import { createProfileApi } from './profile-core';
import { createListsApi } from './lists-core';
import { SETUP_KIND, TAG_KIND } from '#lib/trade/helpers.ts';
import type { Api } from './http';

function fakeApi(responses: Record<string, unknown>, connected = true) {
  const calls: { method: string; path: string; json?: unknown }[] = [];
  const api: Api = {
    connected,
    request: vi.fn(async (method: string, path: string, options?: { json?: unknown }) => {
      calls.push({ method, path, json: options?.json });
      return responses[`${method} ${path}`];
    }) as Api['request']
  };
  return { api, calls };
}

describe('setups and tags over the API', () => {
  test('list unwraps the key for each kind', async () => {
    const { api } = fakeApi({ 'GET /tags': { tags: [{ id: '1', name: 'FOMO' }] } });
    expect(await createHelperApi(api, TAG_KIND).list()).toEqual([{ id: '1', name: 'FOMO' }]);
  });

  test('create, rename and remove call the right routes with tidy names', async () => {
    const { api, calls } = fakeApi({});
    const setups = createHelperApi(api, SETUP_KIND);
    await setups.create('  Gap  and go ');
    await setups.rename('a/b', 'New');
    await setups.remove('abc');
    expect(calls).toEqual([
      { method: 'POST', path: '/setups', json: { name: 'Gap and go' } },
      { method: 'PATCH', path: '/setups/a%2Fb', json: { name: 'New' } },
      { method: 'DELETE', path: '/setups/abc', json: undefined }
    ]);
  });

  test('the offline stand-in keeps names unique and sorted', async () => {
    const { api } = fakeApi({}, false);
    const tags = createHelperApi(api, TAG_KIND);
    await tags.create('b');
    const a = await tags.create('a');
    await expect(tags.create('A')).rejects.toThrow('You already have a tag with that name.');
    expect((await tags.list()).map((t) => t.name)).toEqual(['a', 'b']);
    await tags.rename(a.id, 'c');
    await tags.remove(a.id);
    expect((await tags.list()).map((t) => t.name)).toEqual(['b']);
  });
});

describe('profile over the API', () => {
  test('reads and patches', async () => {
    const profile = { display_name: null, timezone: 'UTC', base_currency: 'USD', plan_id: 'free' };
    const { api, calls } = fakeApi({ 'GET /profile': profile, 'PATCH /profile': profile });
    const p = createProfileApi(api);
    expect(await p.getProfile()).toEqual(profile);
    await p.updateProfile({ timezone: 'UTC' });
    expect(calls[1]).toEqual({ method: 'PATCH', path: '/profile', json: { timezone: 'UTC' } });
  });
});

describe('editing a list', () => {
  test('sends only the changed fields', async () => {
    const list = { id: 'l1', name: 'Swing', broker_id: 'schwab', account_last4: null, is_paper: false };
    const { api, calls } = fakeApi({ 'PATCH /lists/l1': list });
    await createListsApi(api).updateList('l1', { name: 'Swing' });
    expect(calls[0]).toEqual({ method: 'PATCH', path: '/lists/l1', json: { name: 'Swing' } });
  });

  test('the offline stand-in renames and refuses a duplicate name', async () => {
    const { api } = fakeApi({}, false);
    const lists = createListsApi(api);
    const a = await lists.createList({ name: 'A', broker_id: 'other' });
    await lists.createList({ name: 'B', broker_id: 'other' });
    expect((await lists.updateList(a.id, { name: 'C', is_paper: true })).name).toBe('C');
    await expect(lists.updateList(a.id, { name: 'b' })).rejects.toThrow('You already have a list with that name.');
  });
});

import { createAccountApi } from './account-core';

describe('account calls', () => {
  test('export asks for the format and returns the file', async () => {
    const download = vi.fn(async () => ({ blob: new Blob(['x']), filename: 'f.csv' }));
    const api: Api = { connected: true, request: vi.fn() as Api['request'], download };
    const file = await createAccountApi(api).exportData('csv');
    expect(download).toHaveBeenCalledWith('/me/export?format=csv');
    expect(file.filename).toBe('f.csv');
  });

  test('delete sends the typed word and the password', async () => {
    const { api, calls } = fakeApi({ 'POST /me/delete': { status: 'deleted' } });
    await createAccountApi(api).deleteAccount('pw');
    expect(calls[0]).toEqual({ method: 'POST', path: '/me/delete', json: { confirm: 'DELETE', password: 'pw' } });
  });

  test('without an API both explain why they cannot run', async () => {
    const { api } = fakeApi({}, false);
    await expect(createAccountApi(api).exportData('json')).rejects.toThrow('not connected');
    await expect(createAccountApi(api).deleteAccount('pw')).rejects.toThrow('not connected');
  });
});
