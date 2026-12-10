/**
 * The one place where the browser hands trades and imports to TradeLab's servers.
 *
 * The browser only collects what the user types or imports, does the light
 * checks needed for a good form (required fields, "is this a number"), and
 * packs a clean payload. Everything that matters happens on the server:
 * matching fills into trades, normalizing symbols and options, P&L, scoring,
 * de-duplication, analytics. None of that logic belongs in client code.
 *
 * submitTrade calls POST /trades (trades-core.ts). Imports go through
 * imports.ts (preview, confirm, commit). Without PUBLIC_API_URL they resolve
 * { status: 'not_connected' } and the page says so.
 *
 * Return shape: { status: 'ok', id } or { status: 'not_connected' }.
 * Rejects with an ApiError (http.ts) whose message the user can read.
 *
 * Payloads are plain JSON-safe objects. Files travel separately (second
 * argument) so the server can take them as multipart uploads.
 *
 * ---------------------------------------------------------------------------
 * submitTrade payload  (routes/(app)/app/add-trade, src/lib/legacy/addTrade.js)
 * ---------------------------------------------------------------------------
 * {
 *   schema_version: 1,
 *   kind: 'manual_trade',
 *   trade_id: string | null,          // set when editing (?id=...)
 *   time_zone: 'America/New_York',    // the browser's IANA zone
 *   instrument: {
 *     asset_class: 'stock' | 'option' | 'future' | 'crypto',
 *     symbol: 'AAPL',                 // upper-cased, as typed
 *     option_type: 'call' | 'put' | null,   // options only
 *     strike: number | null,                // options only
 *     expiration_date: 'YYYY-MM-DD' | null, // options only
 *     multiplier: number | null             // futures only: dollars per 1.0 point, chosen by the user; null otherwise
 *   },
 *   direction: 'long' | 'short',
 *   list_id: string | null,   // null = no list (the trade is still in All trades)
 *   fills: [{
 *     id?: string,                          // editing: keep to update in place; a fill left out is removed
 *     side: 'buy' | 'sell',
 *     executed_at: 'YYYY-MM-DDTHH:mm:ss',   // wall-clock time in time_zone
 *     quantity: number, price: number, fees: number
 *   }],
 *   plan: { stop_price: number | null, target_price: number | null, planned_risk: number | null },
 *   organize: {
 *     setup_id: string | null,
 *     rating: 1..5 | null,
 *     tags: string[]
 *   },
 *   notes: string,
 *   intent: 'save' | 'save-and-new'
 * }
 * Second argument: File[] of chart screenshots (already checked for type and size).
 *
 * ---------------------------------------------------------------------------
 * submitImport payload  (routes/(app)/app/import, src/lib/legacy/import.js)
 * ---------------------------------------------------------------------------
 * {
 *   schema_version: 1,
 *   kind: 'trade_import',
 *   time_zone: 'America/New_York',
 *   source: {
 *     file_name: string, file_size: number, file_type: 'xlsx' | 'xls' | 'csv' | ...,
 *     sheet_name: string, sheet_count: number,
 *     header_row: number,             // 1-based row of the header in the sheet
 *     headers: string[],              // the sheet's headers, in order (lets the server match known broker layouts)
 *     broker_hint: string | null      // what the user picked ('schwab', ...), never a guess
 *   },
 *   settings: {
 *     list_id: string | null,
 *     date_order: 'auto' | 'mdy' | 'dmy' | 'ymd',   // how to read text dates like 03/04/2026
 *     keep_original_file: boolean
 *   },
 *   mapping: { [field]: headerName },   // field is one of the keys in IMPORT_FIELDS (import.js)
 *   save_mapping_as: string | null,     // name to save this mapping under, if the user asked
 *   rows: [{
 *     row_number: number,               // 1-based row in the sheet, so errors can point back to it
 *     values: { [field]: string },      // mapped cells, as text exactly as in the sheet. executed_at is always filled:
 *                                       // the sheet's date, or today's 'YYYY-MM-DDTHH:mm:ss' in time_zone when the sheet has none
 *     date_assumed?: true,              // set when the date was filled in because the sheet had none
 *     raw: { [header]: string }         // every cell of the row, kept so files can be re-processed
 *   }],
 *   summary: { rows_read: number, rows_included: number, rows_skipped: number, dates_assumed: number }
 * }
 * Second argument: the original File when settings.keep_original_file is true, otherwise null.
 *
 * Cells are sent as the text the user sees. Dates stored as real dates in
 * Excel are sent as 'YYYY-MM-DDTHH:mm:ss'. Turning text into numbers and dates,
 * working out what each row means and building trades all happen on the server.
 */

import { api } from './connection.ts';
import { createTradesApi } from './trades-core.ts';

export type { LogPage, ServerTotals, PairPreview, PairResult, SavedTrade, SubmitResult, TradeLogRow } from './trades-core.ts';

const tradesApi = createTradesApi(api);
export const { submitTrade, getTrade, deleteTrade, previewPair, pairTrades, unpairTrade } = tradesApi;
export const listLogPage = (query: Record<string, string>) => tradesApi.listLogPage(query);
export const { bulkDeleteTrades, bulkTagTrades } = tradesApi;
export const listAllTrades = () => tradesApi.listAllTrades();
export const sampleTradesDismissed = () => tradesApi.sampleTradesDismissed();
export const dismissSampleTrades = () => tradesApi.dismissSampleTrades();
