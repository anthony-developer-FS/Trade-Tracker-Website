/** The app's setup calls, bound to the API client. Logic and docs: setups-core.ts. */
import { api } from './connection.ts';
import { createSetupsApi } from './setups-core.ts';

export type { Setup } from './setups-core.ts';

export const listSetups = createSetupsApi(api).listSetups;
