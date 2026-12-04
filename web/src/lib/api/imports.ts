/** The app's import calls, bound to the API client. Types and docs: imports-core.ts; payload shape: trades.ts. */
import { api } from './connection.ts';
import { createImportsApi } from './imports-core.ts';

export type * from './imports-core.ts';

export const { previewImport, commitImport, suggestMapping, getImportReview } = createImportsApi(api);
