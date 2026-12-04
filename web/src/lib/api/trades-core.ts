/** POST /trades (backend contract, stage 2). Pure; the app's bound copy is in trades.ts. */
import type { Api } from './http.ts';

export type SubmitResult = { status: 'ok'; id?: string } | { status: 'not_connected' };

/** GET /trades/:id: the submitTrade payload (fills carry their id) plus read-only extras. */
export type SavedTrade = {
  id: string;
  source: 'manual' | 'import' | string;
  import_id: string | null;
  editable: boolean;
  time_zone: string;
  instrument: {
    asset_class: string;
    symbol: string;
    option_type: string | null;
    strike: number | null;
    expiration_date: string | null;
    multiplier: number | null;
  };
  direction: 'long' | 'short';
  broker_account_id: string | null;
  fills: { id: string; side: 'buy' | 'sell'; executed_at: string; quantity: number; price: number; fees: number }[];
  plan: { stop_price: number | null; target_price: number | null; planned_risk: number | null };
  organize: { setup_id: string | null; rating: number | null; tags: string[]; trade_list_ids: string[] };
  notes: string;
  screenshots: { id: string; url: string; file_name: string; mime_type: string }[];
};

export function createTradesApi(api: Api) {
  return {
    /** One trade, typed or imported, with fill times as wall-clock times in `timeZone`. Null without an API. */
    async getTrade(id: string, timeZone: string): Promise<SavedTrade | null> {
      if (!api.connected) return null;
      return api.request<SavedTrade>('GET', `/trades/${encodeURIComponent(id)}?time_zone=${encodeURIComponent(timeZone)}`);
    },

    /** Permanent. */
    async deleteTrade(id: string): Promise<void> {
      await api.request('DELETE', `/trades/${encodeURIComponent(id)}`);
    },

    /**
     * Create (trade_id null) or edit a manual trade. Screenshots go as multipart.
     * Rejects with an ApiError: 409 limit_reached (`limit`),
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
