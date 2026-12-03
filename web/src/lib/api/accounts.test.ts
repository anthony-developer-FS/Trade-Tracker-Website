import { beforeEach, describe, expect, test } from 'vitest';
import { assignTradesToAccount, createAccount, getUsage, listAccounts, resetStubAccounts } from './accounts';

beforeEach(() => resetStubAccounts());

describe('account stubs', () => {
  test('createAccount adds an account that listAccounts then returns', async () => {
    const created = await createAccount({ name: 'Swing', broker_id: 'schwab' });
    expect((await listAccounts()).map((a) => a.id)).toContain(created.id);
  });

  test('a third account is refused with the plan message', async () => {
    await createAccount({ name: 'One', broker_id: 'schwab' });
    await createAccount({ name: 'Two', broker_id: 'schwab' });
    await expect(createAccount({ name: 'Three', broker_id: 'schwab' })).rejects.toThrow(
      'Your plan allows 2 accounts. Upgrade to add more.'
    );
  });

  test('invalid input is rejected with the first field message', async () => {
    await expect(createAccount({ name: '', broker_id: 'schwab' })).rejects.toThrow('Give the account a name.');
  });

  test('assignTradesToAccount reports how many trades it moved', async () => {
    expect(await assignTradesToAccount(['t1', 't2'], null)).toEqual({ updated: 2 });
  });

  test('getUsage counts accounts', async () => {
    await createAccount({ name: 'One', broker_id: 'schwab' });
    expect(await getUsage()).toMatchObject({ accounts: 1 });
  });
});
