/**
 * Setups and tags: names the user keeps as helpers for quick selection when adding a trade.
 * Pure: takes the API client. Removing one only takes it off the pick list; saved trades keep it.
 * Without an API URL an in-memory stand-in keeps the screen usable for the current page visit.
 */
import { cleanHelperName, validateHelperName, type HelperItem, type HelperKind } from '#lib/trade/helpers.ts';
import type { Api } from './http.ts';

export type { HelperItem };

export function createHelperApi(api: Api, kind: HelperKind) {
  const path = `/${kind.path}`;
  if (!api.connected) return offlineHelpers(kind);

  return {
    async list(): Promise<HelperItem[]> {
      const data = await api.request<Record<string, HelperItem[]>>('GET', path);
      return data[kind.path] ?? [];
    },
    async create(name: string): Promise<HelperItem> {
      return api.request<HelperItem>('POST', path, { json: { name: cleanHelperName(name) } });
    },
    async rename(id: string, name: string): Promise<HelperItem> {
      return api.request<HelperItem>('PATCH', `${path}/${encodeURIComponent(id)}`, { json: { name: cleanHelperName(name) } });
    },
    async remove(id: string): Promise<void> {
      await api.request('DELETE', `${path}/${encodeURIComponent(id)}`);
    }
  };
}

function offlineHelpers(kind: HelperKind) {
  let items: HelperItem[] = [];
  let nextId = 1;
  const check = (name: string, ignoreId?: string): string => {
    const result = validateHelperName(name, items.filter((i) => i.id !== ignoreId), kind);
    if (!result.ok) throw new Error(result.error);
    return result.name;
  };
  return {
    async list(): Promise<HelperItem[]> {
      return items.slice().sort((a, b) => a.name.localeCompare(b.name));
    },
    async create(name: string): Promise<HelperItem> {
      const item = { id: `stub-${kind.noun}-${nextId++}`, name: check(name) };
      items.push(item);
      return item;
    },
    async rename(id: string, name: string): Promise<HelperItem> {
      const clean = check(name, id);
      items = items.map((i) => (i.id === id ? { ...i, name: clean } : i));
      return items.find((i) => i.id === id) as HelperItem;
    },
    async remove(id: string): Promise<void> {
      items = items.filter((i) => i.id !== id);
    }
  };
}
