/**
 * Export and delete account (backend: GET /me/export, POST /me/delete). Pure: takes the API client.
 * Without an API URL there is nothing to export or delete, and the calls say so.
 */
import type { Api } from './http.ts';

export type ExportFormat = 'csv' | 'json';

const NOT_CONNECTED = 'TradeLab is not connected to its server here, so there is nothing to export or delete.';

export function createAccountApi(api: Api) {
  return {
    async exportData(format: ExportFormat): Promise<{ blob: Blob; filename: string }> {
      if (!api.connected || !api.download) throw new Error(NOT_CONNECTED);
      return api.download(`/me/export?format=${format}`);
    },
    /** Permanent. The server checks the password and that "DELETE" was typed. */
    async deleteAccount(password: string): Promise<void> {
      if (!api.connected) throw new Error(NOT_CONNECTED);
      await api.request('POST', '/me/delete', { json: { confirm: 'DELETE', password } });
    }
  };
}
