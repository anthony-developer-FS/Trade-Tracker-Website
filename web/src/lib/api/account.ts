/** The app's export and delete-account calls, bound to the API client. Logic and docs: account-core.ts. */
import { api } from './connection.ts';
import { createAccountApi } from './account-core.ts';

export type { ExportFormat } from './account-core.ts';

const account = createAccountApi(api);

export const exportData = account.exportData;
export const deleteAccount = account.deleteAccount;
