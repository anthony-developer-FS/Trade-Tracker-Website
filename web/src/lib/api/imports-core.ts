/**
 * Broker imports (backend contract, "Imports (stage 3)"). Pure; the app's bound
 * copy is imports.ts. The flow: preview, answer the confirm issues, commit,
 * then review overlaps with manual trades.
 */
import { ApiError, type Api } from './http.ts';

export type IssueChoice = { id: string; label: string };
export type ImportIssue = {
  id: string;
  kind: 'position_crosses_zero' | 'duplicates' | 'date_order' | 'open_at_end' | 'trade_limit' | string;
  severity: 'confirm' | 'warning' | 'blocking';
  message: string;
  rows?: number[];
  choices?: IssueChoice[];
};
export type ImportSummary = {
  rows_read: number;
  rows_valid: number;
  rows_with_errors: number;
  duplicates: number;
  fills: number;
  trades: number;
  trades_open: number;
};
export type ImportPreview = {
  status: 'preview';
  summary: ImportSummary;
  trade_limit: { used: number; limit: number | null; would_create: number; ok: boolean };
  row_errors: { row_number: number; message: string }[];
  issues: ImportIssue[];
};
export type Overlap = { trade_id: string; manual_trade_id: string; symbol: string; opened_at: string; closed_at: string | null };
export type ImportReview = { overlaps: Overlap[] };
export type ImportSaved = {
  status: 'ok';
  id: string;
  summary: ImportSummary;
  row_errors: { row_number: number; message: string }[];
  review: ImportReview;
  warnings: string[];
};
export type Decisions = Record<string, string>;

export type PreviewResult = { status: 'preview'; preview: ImportPreview } | { status: 'not_connected' };
export type CommitResult =
  | { status: 'ok'; result: ImportSaved }
  | { status: 'needs_confirmation'; preview: ImportPreview }
  | { status: 'not_connected' };

function withMode(payload: unknown, mode: 'preview' | 'commit', decisions: Decisions) {
  return { ...(payload as object), mode, decisions };
}

export function createImportsApi(api: Api) {
  return {
    async previewImport(payload: unknown, decisions: Decisions): Promise<PreviewResult> {
      if (!api.connected) return { status: 'not_connected' };
      const preview = await api.request<ImportPreview>('POST', '/imports', { json: withMode(payload, 'preview', decisions) });
      return { status: 'preview', preview };
    },

    /** Saves the import. Unanswered questions come back as a fresh preview, nothing saved. */
    async commitImport(payload: unknown, decisions: Decisions, originalFile: File | null): Promise<CommitResult> {
      if (!api.connected) return { status: 'not_connected' };
      const body = withMode(payload, 'commit', decisions);
      try {
        let result: ImportSaved;
        if (originalFile) {
          const form = new FormData();
          form.append('payload', JSON.stringify(body));
          form.append('file', originalFile, originalFile.name);
          result = await api.request<ImportSaved>('POST', '/imports', { form });
        } else {
          result = await api.request<ImportSaved>('POST', '/imports', { json: body });
        }
        return { status: 'ok', result };
      } catch (error) {
        if (error instanceof ApiError && error.code === 'confirmation_required' && error.body) {
          return { status: 'needs_confirmation', preview: error.body as unknown as ImportPreview };
        }
        throw error;
      }
    },

    /** The user's saved (or a built-in) column mapping for these headers, or null. */
    async suggestMapping(broker: string, headers: string[]): Promise<{ mapping: Record<string, string> | null; template_name: string | null }> {
      if (!api.connected) return { mapping: null, template_name: null };
      return api.request('POST', '/imports/suggest-mapping', { json: { broker, headers } });
    },

    async getImportReview(importId: string): Promise<ImportReview> {
      return api.request<ImportReview>('GET', `/imports/${encodeURIComponent(importId)}/review`);
    }
  };
}
