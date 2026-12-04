/** POST /trades (backend contract, stage 2). Pure; the app's bound copy is in trades.ts. */
import type { Api } from './http.ts';

export type SubmitResult = { status: 'ok'; id?: string } | { status: 'not_connected' };

export function createTradesApi(api: Api) {
  return {
    /**
     * Create (trade_id null) or edit a manual trade. Screenshots go as multipart.
     * Rejects with an ApiError: 409 limit_reached (`limit`), 409 not_editable,
     * 400 invalid_payload (message names the field), 404 not_found.
     */
    async submitTrade(payload: unknown, screenshots: File[]): Promise<SubmitResult> {
      if (!api.connected) {
        console.info('[TradeLab] No API URL set, so the trade was not sent. Payload:', payload, screenshots);
        return { status: 'not_connected' };
      }
      if (!screenshots.length) {
        return api.request<{ status: 'ok'; id: string }>('POST', '/trades', { json: payload });
      }
      const form = new FormData();
      form.append('payload', JSON.stringify(payload));
      for (const file of screenshots) form.append('screenshots', file, file.name);
      return api.request<{ status: 'ok'; id: string }>('POST', '/trades', { form });
    }
  };
}
