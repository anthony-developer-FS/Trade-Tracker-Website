/** The app's setup and tag management calls, bound to the API client. Logic and docs: named-core.ts. */
import { api } from './connection.ts';
import { createHelperApi } from './named-core.ts';
import { SETUP_KIND, TAG_KIND } from '#lib/trade/helpers.ts';

export type { HelperItem } from './named-core.ts';

export const setupsApi = createHelperApi(api, SETUP_KIND);
export const tagsApi = createHelperApi(api, TAG_KIND);
