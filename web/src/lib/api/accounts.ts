/** The app's account and usage calls, bound to the API client. Logic and docs: accounts-core.ts. */
import { BROKERS } from '#lib/trade/accounts.ts';
import { api } from './connection.ts';
import { createAccountsApi } from './accounts-core.ts';

export type { Account, AccountInput, Meter, Usage } from './accounts-core.ts';

const accounts = createAccountsApi(api);

export const listAccounts = accounts.listAccounts;
export const createAccount = accounts.createAccount;
export const deleteAccount = accounts.deleteAccount;
export const assignTradesToAccount = accounts.assignTradesToAccount;
export const getUsage = accounts.getUsage;

export { BROKERS };
