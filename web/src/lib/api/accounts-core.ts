/**
 * Account and usage calls (backend contract: "Accounts and usage (stage 4)").
 * Pure: takes the API client, so it can be tested. The app's bound copy is accounts.ts.
 *
 * Without an API URL (local work, previews) an in-memory stand-in keeps the
 * screens usable for the current page visit.
 */
import { validateAccountInput, type Account } from '#lib/trade/accounts.ts';
import { FREE_MAX_ACCOUNTS, FREE_MAX_SCREENSHOTS, FREE_MAX_TRADES } from '#lib/trade/limits.ts';
import type { Meter } from '#lib/trade/limits.ts';
import type { Api } from './http.ts';

export type { Account } from '#lib/trade/accounts.ts';

export type { Meter };
export type Usage = { trades: Meter; accounts: Meter; screenshots: Meter };

export type AccountInput = { name: string; broker_id: string; account_last4?: string; is_paper?: boolean };

export function createAccountsApi(api: Api) {
  if (!api.connected) return offlineAccounts();

  return {
    async listAccounts(): Promise<Account[]> {
      const data = await api.request<{ accounts: Account[] }>('GET', '/accounts');
      return data.accounts;
    },
    async createAccount(input: AccountInput): Promise<Account> {
      return api.request<Account>('POST', '/accounts', { json: input });
    },
    /** Deletes the account. Its trades stay (in All accounts) with no account. */
    async deleteAccount(id: string): Promise<{ tradesUnlinked: number }> {
      const data = await api.request<{ trades_unlinked: number }>('DELETE', `/accounts/${encodeURIComponent(id)}`);
      return { tradesUnlinked: data.trades_unlinked ?? 0 };
    },
    /** Files trades under an account; null takes them out of any account. */
    async assignTradesToAccount(tradeIds: string[], accountId: string | null): Promise<{ updated: number }> {
      return api.request<{ updated: number }>('POST', '/accounts/assign', {
        json: { trade_ids: tradeIds, account_id: accountId }
      });
    },
    async getUsage(): Promise<Usage> {
      const data = await api.request<{ usage: Usage }>('GET', '/usage');
      return data.usage;
    }
  };
}

function offlineAccounts() {
  let accounts: Account[] = [];
  let nextId = 1;
  const note = (name: string) => console.info(`[TradeLab] ${name}: no API URL set, using an in-memory stand-in.`);

  return {
    async listAccounts(): Promise<Account[]> {
      note('listAccounts');
      return accounts.slice();
    },
    async createAccount(input: AccountInput): Promise<Account> {
      note('createAccount');
      if (accounts.length >= FREE_MAX_ACCOUNTS) {
        throw new Error(`Your plan allows ${FREE_MAX_ACCOUNTS} accounts. Upgrade to add more.`);
      }
      const result = validateAccountInput(input, accounts);
      if (!result.ok) throw new Error(Object.values(result.errors)[0] as string);
      const account: Account = { id: `stub-account-${nextId++}`, ...result.value };
      accounts.push(account);
      return account;
    },
    async deleteAccount(id: string): Promise<{ tradesUnlinked: number }> {
      note('deleteAccount');
      accounts = accounts.filter((a) => a.id !== id);
      return { tradesUnlinked: 0 };
    },
    async assignTradesToAccount(tradeIds: string[], accountId: string | null): Promise<{ updated: number }> {
      note('assignTradesToAccount');
      void accountId;
      return { updated: tradeIds.length };
    },
    async getUsage(): Promise<Usage> {
      note('getUsage');
      return {
        trades: { used: 0, limit: FREE_MAX_TRADES },
        accounts: { used: accounts.length, limit: FREE_MAX_ACCOUNTS },
        screenshots: { used: 0, limit: FREE_MAX_SCREENSHOTS }
      };
    }
  };
}
