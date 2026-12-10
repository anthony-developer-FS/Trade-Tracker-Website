/**
 * List and usage calls (backend contract: "Lists and usage (stage 4)").
 * Pure: takes the API client, so it can be tested. The app's bound copy is lists.ts.
 *
 * Without an API URL (local work, previews) an in-memory stand-in keeps the
 * screens usable for the current page visit.
 */
import { validateListInput, type List } from '#lib/trade/lists.ts';
import { FREE_MAX_LISTS, FREE_MAX_SCREENSHOTS, FREE_MAX_TRADES } from '#lib/trade/limits.ts';
import type { Meter } from '#lib/trade/limits.ts';
import type { Api } from './http.ts';

export type { List } from '#lib/trade/lists.ts';

export type { Meter };
export type Usage = { trades: Meter; lists: Meter; screenshots: Meter };

export type ListInput = {
  name: string;
  broker_id: string;
  account_last4?: string;
  is_paper?: boolean;
  /** Optional; null clears it. */
  starting_balance?: number | null;
  planned_risk_pct?: number | null;
};

export function createListsApi(api: Api) {
  if (!api.connected) return offlineLists();

  return {
    async getLists(): Promise<List[]> {
      const data = await api.request<{ lists: List[] }>('GET', '/lists');
      return data.lists;
    },
    async createList(input: ListInput): Promise<List> {
      return api.request<List>('POST', '/lists', { json: input });
    },
    /** Changes a list's name, broker, last four digits, paper flag, starting balance or planned risk %. */
    async updateList(id: string, patch: Partial<ListInput>): Promise<List> {
      return api.request<List>('PATCH', `/lists/${encodeURIComponent(id)}`, { json: patch });
    },
    /** Deletes the list. Its trades stay (in All trades) with no list. */
    async deleteList(id: string): Promise<{ tradesUnlinked: number }> {
      const data = await api.request<{ trades_unlinked: number }>('DELETE', `/lists/${encodeURIComponent(id)}`);
      return { tradesUnlinked: data.trades_unlinked ?? 0 };
    },
    /** Files trades under a list; null takes them out of any list. */
    async assignTradesToList(tradeIds: string[], listId: string | null): Promise<{ updated: number }> {
      return api.request<{ updated: number }>('POST', '/lists/assign', {
        json: { trade_ids: tradeIds, list_id: listId }
      });
    },
    async getUsage(): Promise<Usage> {
      const data = await api.request<{ usage: Usage }>('GET', '/usage');
      return data.usage;
    }
  };
}

function offlineLists() {
  let lists: List[] = [];
  let nextId = 1;
  const note = (name: string) => console.info(`[TradeLab] ${name}: no API URL set, using an in-memory stand-in.`);

  return {
    async getLists(): Promise<List[]> {
      note('getLists');
      return lists.slice();
    },
    async createList(input: ListInput): Promise<List> {
      note('createList');
      if (lists.length >= FREE_MAX_LISTS) {
        throw new Error(`Your plan allows ${FREE_MAX_LISTS} lists. Upgrade to add more.`);
      }
      const result = validateListInput(input, lists);
      if (!result.ok) throw new Error(Object.values(result.errors)[0] as string);
      const list: List = { id: `stub-list-${nextId++}`, ...result.value };
      lists.push(list);
      return list;
    },
    async updateList(id: string, patch: Partial<ListInput>): Promise<List> {
      note('updateList');
      const current = lists.find((l) => l.id === id);
      if (!current) throw new Error('That list was not found.');
      const merged = { name: current.name, broker_id: current.broker_id, account_last4: current.account_last4 ?? '', is_paper: current.is_paper, starting_balance: current.starting_balance, planned_risk_pct: current.planned_risk_pct, ...patch };
      const result = validateListInput(merged, lists.filter((l) => l.id !== id));
      if (!result.ok) throw new Error(Object.values(result.errors)[0] as string);
      const updated: List = { id, ...result.value };
      lists = lists.map((l) => (l.id === id ? updated : l));
      return updated;
    },
    async deleteList(id: string): Promise<{ tradesUnlinked: number }> {
      note('deleteList');
      lists = lists.filter((a) => a.id !== id);
      return { tradesUnlinked: 0 };
    },
    async assignTradesToList(tradeIds: string[], listId: string | null): Promise<{ updated: number }> {
      note('assignTradesToList');
      void listId;
      return { updated: tradeIds.length };
    },
    async getUsage(): Promise<Usage> {
      note('getUsage');
      return {
        trades: { used: 0, limit: FREE_MAX_TRADES },
        lists: { used: lists.length, limit: FREE_MAX_LISTS },
        screenshots: { used: 0, limit: FREE_MAX_SCREENSHOTS }
      };
    }
  };
}
