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
  list_id: string | null;
  fills: { id: string; side: 'buy' | 'sell'; executed_at: string; quantity: number; price: number; fees: number }[];
  plan: { stop_price: number | null; target_price: number | null; planned_risk: number | null };
  organize: { setup_id: string | null; rating: number | null; tags: string[] };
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
    },

    /** GET /trades: one page of the trade log, newest first (rows from the trade_log view). */
    async listTrades(opts: { limit?: number; cursor?: string | null } = {}): Promise<TradePage> {
      const params = new URLSearchParams({ limit: String(opts.limit ?? 50) });
      if (opts.cursor) params.set('cursor', opts.cursor);
      return api.request<TradePage>('GET', `/trades?${params.toString().replace(/\+/g, '%20')}`);
    },

    /** GET /trades in page mode: one numbered page with the total, the totals strip and the market tab counts. Null without an API. */
    async listLogPage(query: Record<string, string>): Promise<LogPage | null> {
      if (!api.connected) return null;
      return api.request<LogPage>('GET', `/trades?${new URLSearchParams(query).toString().replace(/\+/g, '%20')}`);
    },

    /** POST /trades/bulk-delete: permanent. 409 conflict when one of the trades was made by pairing. */
    async bulkDeleteTrades(tradeIds: string[]): Promise<{ status: 'ok'; deleted: number }> {
      return api.request('POST', '/trades/bulk-delete', { json: { trade_ids: tradeIds } });
    },

    /** POST /trades/bulk-tag: adds one tag (created on first use) to every listed trade. */
    async bulkTagTrades(tradeIds: string[], tag: string): Promise<{ status: 'ok'; tagged: number }> {
      return api.request('POST', '/trades/bulk-tag', { json: { trade_ids: tradeIds, tag } });
    },

    /**
     * GET /me/sample-trades: true once the Trade log's sample rows are gone for good for this user
     * (first real trade, or Clear samples). Stored on the server, so it holds in every browser.
     */
    async sampleTradesDismissed(): Promise<boolean> {
      const data = await api.request<{ dismissed: boolean }>('GET', '/me/sample-trades');
      return data.dismissed === true;
    },

    /** POST /me/sample-trades/dismiss: the Clear samples button. Permanent. */
    async dismissSampleTrades(): Promise<void> {
      await api.request('POST', '/me/sample-trades/dismiss');
    },

    /** What pairing these open trades would do (totals, what stays open, P&L), or why it can't. */
    async previewPair(tradeIds: string[]): Promise<PairPreview> {
      return api.request<PairPreview>('POST', '/trades/pair', { json: { trade_ids: tradeIds, mode: 'preview' } });
    },

    /** Joins the trades into one closed trade (plus an open remainder when quantities differ). */
    async pairTrades(tradeIds: string[]): Promise<PairResult> {
      return api.request<PairResult>('POST', '/trades/pair', { json: { trade_ids: tradeIds, mode: 'commit' } });
    },

    /** Undoes the latest pairing of a joined trade (or its remainder). 404 not_paired, 409 cannot_unpair. */
    async unpairTrade(id: string): Promise<{ status: 'ok'; trade_ids: string[] }> {
      return api.request('POST', `/trades/${encodeURIComponent(id)}/unpair`);
    },

    /** Every trade in the log, following next_cursor. Null without an API. */
    async listAllTrades(): Promise<TradeLogRow[] | null> {
      if (!api.connected) return null;
      const all: TradeLogRow[] = [];
      let cursor: string | null = null;
      for (let guard = 0; guard < 100; guard++) {
        const page: TradePage = await this.listTrades({ limit: 200, cursor });
        all.push(...page.trades);
        cursor = page.next_cursor;
        if (!cursor) break;
      }
      return all;
    }
  };
}

/** One row of GET /trades (the trade_log view). Numbers may arrive as numeric strings. */
export type TradeLogRow = Record<string, unknown> & { id: string };
export type TradePage = { trades: TradeLogRow[]; next_cursor: string | null; incomplete_count?: number };

/** The server's totals strip for the current filters. */
export type ServerTotals = { count: number; net_pnl: number; wins: number; losses: number; win_rate: number | null; profit_factor: number | null; fees: number };
export type LogPage = TradePage & { total: number; totals: ServerTotals; market_counts: Record<string, number> };

/** POST /trades/pair with mode 'preview': what pairing would do, or why it can't. Nothing is saved. */
export type PairPreview =
  | {
      status: 'preview';
      can_pair: true;
      bought: number;
      sold: number;
      matched: number;
      remaining_open_quantity: number;
      remaining_open_side: 'buy' | 'sell' | null;
      pnl: number | null;
      gross_pnl?: number | null;
      fees?: number | null;
      trade_status?: string;
    }
  | { status: 'preview'; can_pair: false; error: string; message: string; trade_ids?: string[] };

export type PairResult = { status: 'ok'; trade_id: string; remainder_trade_id: string | null; pnl?: number | null };
