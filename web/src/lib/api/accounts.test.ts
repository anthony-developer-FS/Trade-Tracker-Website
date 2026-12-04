import { beforeEach, describe, expect, test, vi } from 'vitest';
import { createAccountsApi } from './accounts-core';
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

const acct = { id: 'a1', name: 'Swing', broker_id: 'schwab', account_last4: null, is_paper: false };

describe('accounts over the API', () => {
  test('listAccounts unwraps { accounts }', async () => {
    const { api } = fakeApi({ 'GET /accounts': { accounts: [acct] } });
    expect(await createAccountsApi(api).listAccounts()).toEqual([acct]);
  });

  test('createAccount posts the input and returns the account', async () => {
    const { api, calls } = fakeApi({ 'POST /accounts': acct });
    const created = await createAccountsApi(api).createAccount({ name: 'Swing', broker_id: 'schwab' });
    expect(created).toEqual(acct);
    expect(calls[0].json).toEqual({ name: 'Swing', broker_id: 'schwab' });
  });

  test('createAccount passes server errors through', async () => {
    const { api } = fakeApi({ 'POST /accounts': new ApiError(409, 'conflict', 'You already have an account with that name.') });
    await expect(createAccountsApi(api).createAccount({ name: 'Swing', broker_id: 'schwab' })).rejects.toThrow(
      'You already have an account with that name.'
    );
  });

  test('deleteAccount returns how many trades lost the tag', async () => {
    const { api, calls } = fakeApi({ 'DELETE /accounts/a%201': { status: 'ok', trades_unlinked: 4 } });
    expect(await createAccountsApi(api).deleteAccount('a 1')).toEqual({ tradesUnlinked: 4 });
    expect(calls[0].path).toBe('/accounts/a%201');
  });

  test('assignTradesToAccount sends ids and account (null = no account)', async () => {
    const { api, calls } = fakeApi({ 'POST /accounts/assign': { updated: 2 } });
    expect(await createAccountsApi(api).assignTradesToAccount(['t1', 't2'], null)).toEqual({ updated: 2 });
    expect(calls[0].json).toEqual({ trade_ids: ['t1', 't2'], account_id: null });
  });

  test('getUsage returns used and limit per meter, null meaning unlimited', async () => {
    const usage = { trades: { used: 4, limit: 150 }, accounts: { used: 1, limit: null }, screenshots: { used: 0, limit: 5 } };
    const { api } = fakeApi({ 'GET /usage': { usage, trades: 4, accounts: 1, screenshots: 0 } });
    expect(await createAccountsApi(api).getUsage()).toEqual(usage);
  });
});

describe('accounts without an API (offline stand-in)', () => {
  const offline: Api = { connected: false, request: vi.fn() as Api['request'] };
  let accounts: ReturnType<typeof createAccountsApi>;
  beforeEach(() => { accounts = createAccountsApi(offline); });

  test('createAccount adds an account that listAccounts then returns', async () => {
    const created = await accounts.createAccount({ name: 'Swing', broker_id: 'schwab' });
    expect((await accounts.listAccounts()).map((a) => a.id)).toContain(created.id);
    expect(offline.request).not.toHaveBeenCalled();
  });

  test('a third account is refused with the plan message', async () => {
    await accounts.createAccount({ name: 'One', broker_id: 'schwab' });
    await accounts.createAccount({ name: 'Two', broker_id: 'schwab' });
    await expect(accounts.createAccount({ name: 'Three', broker_id: 'schwab' })).rejects.toThrow(
      'Your plan allows 2 accounts. Upgrade to add more.'
    );
  });

  test('deleteAccount removes it', async () => {
    const a = await accounts.createAccount({ name: 'One', broker_id: 'schwab' });
    await accounts.deleteAccount(a.id);
    expect(await accounts.listAccounts()).toEqual([]);
  });

  test('getUsage uses the free plan limits', async () => {
    await accounts.createAccount({ name: 'One', broker_id: 'schwab' });
    expect(await accounts.getUsage()).toEqual({
      trades: { used: 0, limit: 150 },
      accounts: { used: 1, limit: 2 },
      screenshots: { used: 0, limit: 5 }
    });
  });
});
