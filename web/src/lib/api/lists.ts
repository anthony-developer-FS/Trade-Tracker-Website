/** The app's list and usage calls, bound to the API client. Logic and docs: lists-core.ts. */
import { BROKERS } from '#lib/trade/lists.ts';
import { api } from './connection.ts';
import { createListsApi } from './lists-core.ts';

export type { List, ListInput, Meter, Usage } from './lists-core.ts';

const lists = createListsApi(api);

export const getLists = lists.getLists;
export const createList = lists.createList;
export const updateList = lists.updateList;
export const deleteList = lists.deleteList;
export const assignTradesToList = lists.assignTradesToList;
export const getUsage = lists.getUsage;

export { BROKERS };
