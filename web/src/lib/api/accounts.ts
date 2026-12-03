/**
 * Account and usage calls for the Add Trade, Import and Trades pages.
 *
 * STUBS, like submitTrade in trades.ts: nothing is stored on a server yet. They
 * keep a list in memory for the current page visit so the screens can be used
 * and checked. When the backend is ready, replace each body with the real call
 * and keep the signature and return shape, so the pages need no changes.
 * Contract: the "TradeLab Backend Handoff" doc, Functions section.
 */
import { BROKERS, validateAccountInput, type Account } from '#lib/trade/accounts.ts';
import { FREE_MAX_ACCOUNTS } from '#lib/trade/limits.ts';

export type { Account } from '#lib/trade/accounts.ts';

let accounts: Account[] = [];
let nextId = 1;

/** Test helper: forget the in-memory accounts. */
export function resetStubAccounts(): void {
  accounts = [];
  nextId = 1;
}

function notConnected(name: string): void {
  console.info(`[TradeLab] ${name} is not connected to a server yet.`);
}

// TODO(server): GET the user's non-archived accounts.
export async function listAccounts(): Promise<Account[]> {
  notConnected('listAccounts');
  return accounts.slice();
}

// TODO(server): create the account; the server enforces the plan limit and unique names.
export async function createAccount(input: {
  name: string;
  broker_id: string;
  account_last4?: string;
  is_paper?: boolean;
}): Promise<Account> {
  notConnected('createAccount');
  if (accounts.length >= FREE_MAX_ACCOUNTS) {
    throw new Error(`Your plan allows ${FREE_MAX_ACCOUNTS} accounts. Upgrade to add more.`);
  }
  const result = validateAccountInput(input, accounts);
  if (!result.ok) throw new Error(Object.values(result.errors)[0] as string);
  const account: Account = { id: `stub-account-${nextId++}`, ...result.value };
  accounts.push(account);
  return account;
}

// TODO(server): set trades.broker_account_id for these trades; null moves them back to Main.
export async function assignTradesToAccount(tradeIds: string[], accountId: string | null): Promise<{ updated: number }> {
  notConnected('assignTradesToAccount');
  void accountId;
  return { updated: tradeIds.length };
}

// TODO(server): real counts. The limits themselves live in #lib/trade/limits.
export async function getUsage(): Promise<{ trades: number; accounts: number; screenshots: number }> {
  notConnected('getUsage');
  return { trades: 0, accounts: accounts.length, screenshots: 0 };
}

export { BROKERS };
