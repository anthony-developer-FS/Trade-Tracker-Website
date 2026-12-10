import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createListsApi } from './lists-core';
import type { Api } from './http';
import { ApiError } from './http';

function fakeApi(responses: Record<string, unknown>) {
  const calls: { method: string; path: string; json?: unknown }[] = [];
  const api: Api = {
    connected: true,
    request: vi.fn(async (method: string, path: string, options?: { json?: unknown }) => {
      calls.push({ method, path, json: options?.json });
      const r = responses[`${method} ${path}`];
      if (r instanceof Error) throw r;
      return r;
    }) as Api['request']
  };
  return { api, calls };
}

const acct = { id: 'a1', name: 'Swing', broker_id: 'schwab', account_last4: null, is_paper: false, starting_balance: null, planned_risk_pct: null };

describe('lists over the API', () => {
  test('getLists unwraps { lists }', async () => {
    const { api } = fakeApi({ 'GET /lists': { lists: [acct] } });
    expect(await createListsApi(api).getLists()).toEqual([acct]);
  });

  test('createList posts the input and returns the list', async () => {
    const { api, calls } = fakeApi({ 'POST /lists': acct });
    const created = await createListsApi(api).createList({ name: 'Swing', broker_id: 'schwab' });
    expect(created).toEqual(acct);
    expect(calls[0].json).toEqual({ name: 'Swing', broker_id: 'schwab' });
  });

  test('createList passes server errors through', async () => {
    const { api } = fakeApi({ 'POST /lists': new ApiError(409, 'conflict', 'You already have a list with that name.') });
    await expect(createListsApi(api).createList({ name: 'Swing', broker_id: 'schwab' })).rejects.toThrow(
      'You already have a list with that name.'
    );
  });

  test('deleteList returns how many trades lost the tag', async () => {
    const { api, calls } = fakeApi({ 'DELETE /lists/a%201': { status: 'ok', trades_unlinked: 4 } });
    expect(await createListsApi(api).deleteList('a 1')).toEqual({ tradesUnlinked: 4 });
    expect(calls[0].path).toBe('/lists/a%201');
  });

  test('assignTradesToList sends ids and list (null = no list)', async () => {
    const { api, calls } = fakeApi({ 'POST /lists/assign': { updated: 2 } });
    expect(await createListsApi(api).assignTradesToList(['t1', 't2'], null)).toEqual({ updated: 2 });
    expect(calls[0].json).toEqual({ trade_ids: ['t1', 't2'], list_id: null });
  });

  test('getUsage returns used and limit per meter, null meaning unlimited', async () => {
    const usage = { trades: { used: 4, limit: 150 }, lists: { used: 1, limit: null }, screenshots: { used: 0, limit: 5 } };
    const { api } = fakeApi({ 'GET /usage': { usage, trades: 4, lists: 1, screenshots: 0 } });
    expect(await createListsApi(api).getUsage()).toEqual(usage);
  });
});

describe('planned risk on lists', () => {
  test('updateList can clear the balance with null', async () => {
    const { api, calls } = fakeApi({ 'PATCH /lists/a1': { ...acct } });
    await createListsApi(api).updateList('a1', { starting_balance: null, planned_risk_pct: 2 });
    expect(calls[0].json).toEqual({ starting_balance: null, planned_risk_pct: 2 });
  });

  test('the offline stand-in keeps the balance and risk, and an edit leaves them alone', async () => {
    const lists = createListsApi({ connected: false, request: vi.fn() as Api['request'] });
    const made = await lists.createList({ name: 'Swing', broker_id: 'schwab', starting_balance: 25000, planned_risk_pct: 1 });
    expect(made).toMatchObject({ starting_balance: 25000, planned_risk_pct: 1 });
    const renamed = await lists.updateList(made.id, { name: 'Swing 2' });
    expect(renamed).toMatchObject({ name: 'Swing 2', starting_balance: 25000, planned_risk_pct: 1 });
  });
});

describe('lists without an API (offline stand-in)', () => {
  const offline: Api = { connected: false, request: vi.fn() as Api['request'] };
  let lists: ReturnType<typeof createListsApi>;
  beforeEach(() => { lists = createListsApi(offline); });

  test('createList adds a list that getLists then returns', async () => {
    const created = await lists.createList({ name: 'Swing', broker_id: 'schwab' });
    expect((await lists.getLists()).map((a) => a.id)).toContain(created.id);
    expect(offline.request).not.toHaveBeenCalled();
  });

  test('a third list is refused with the plan message', async () => {
    await lists.createList({ name: 'One', broker_id: 'schwab' });
    await lists.createList({ name: 'Two', broker_id: 'schwab' });
    await expect(lists.createList({ name: 'Three', broker_id: 'schwab' })).rejects.toThrow(
      'Your plan allows 2 lists. Upgrade to add more.'
    );
  });

  test('deleteList removes it', async () => {
    const a = await lists.createList({ name: 'One', broker_id: 'schwab' });
    await lists.deleteList(a.id);
    expect(await lists.getLists()).toEqual([]);
  });

  test('getUsage uses the free plan limits', async () => {
    await lists.createList({ name: 'One', broker_id: 'schwab' });
    expect(await lists.getUsage()).toEqual({
      trades: { used: 0, limit: 150 },
      lists: { used: 1, limit: 2 },
      screenshots: { used: 0, limit: 5 }
    });
  });
});
