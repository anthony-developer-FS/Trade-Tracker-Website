/**
 * Recognizing broker exports on the import page, pure and tested.
 *
 * recognizeBroker(matrix) looks at a sheet (rows of text cells) and, when it is a
 * known export, rewrites it into one shared set of columns (NORMAL_HEADERS) that
 * the page's column matcher fills in by itself. Unknown sheets return null and
 * go through the normal "match your columns" flow.
 *
 * Known: Charles Schwab (CSV and JSON "Transactions"), Fidelity ("History for
 * Account" CSV), thinkorswim desktop ("AccountStatement" CSV), Robinhood (account
 * activity CSV).
 *
 * A cell that shows only ####, which Excel writes when a column was too narrow,
 * is treated as empty. The row is kept; the page then fills in a missing date.
 *
 * Dates come out as ISO (YYYY-MM-DD, plus THH:mm:ss when the export has a time)
 * so day/month order is never a question. Rows that are not trades (interest,
 * dividends, transfers, reinvestments, disclaimers) are dropped and counted.
 * What a row means as a trade is still decided by the server.
 */

export type BrokerId = 'schwab' | 'fidelity' | 'thinkorswim' | 'robinhood';

export const NORMAL_HEADERS = [
  'Date', 'Symbol', 'Action', 'Quantity', 'Price', 'Fees',
  'Asset class', 'Option type', 'Strike', 'Expiration', 'Description'
] as const;

export type Recognized = {
  broker: BrokerId;
  label: string;
  /** Header row first, then one row per trade, in NORMAL_HEADERS order. */
  matrix: string[][];
  /** For each matrix row, its row number in the original sheet (the header row maps to 0). */
  rowNumbers: number[];
  /** Rows left out because they are not trades or could not be turned into one. */
  skipped: number;
  /** Plain-language things the user should know about, shown on the review screen. */
  notes: string[];
};

type Fill = {
  n: number;
  date: string;
  symbol: string;
  action: string;
  qty: string;
  price: string;
  fees: string;
  assetClass: string;
  optionType: string;
  strike: string;
  expiration: string;
  description: string;
  /** Option closed without a trade (expired worthless): side is worked out afterwards. */
  expired?: boolean;
};

const clean = (v: unknown) => String(v ?? '').replace(/^﻿/, '').trim();
const lower = (v: unknown) => clean(v).toLowerCase();
const pad = (n: number | string) => String(n).padStart(2, '0');

/** "$1,234.50", "-$3", "($3)", "+100" -> "1234.50", "3", "3", "100" (sign dropped; callers decide). '' when it is not a number. */
function money(v: unknown): string {
  const t = clean(v).replace(/[$,\s()+-]/g, '');
  return /^\d*\.?\d+$/.test(t) ? t : '';
}
const asNumber = (v: string) => (v === '' ? NaN : Number(v));

function fmt(n: number): string {
  return String(Math.round(n * 10000) / 10000);
}

/** Total of several fee cells ("" when there are none). */
function feeSum(...cells: unknown[]): string {
  let total = 0;
  let any = false;
  for (const c of cells) {
    const n = asNumber(money(c));
    if (!Number.isNaN(n)) { total += n; any = true; }
  }
  return any && total !== 0 ? fmt(total) : '';
}

const MONTHS: Record<string, string> = {
  JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12'
};

/** "6/20/2025", "9/26/24 07:06:45", "2025-06-20T10:00:00" -> ISO date, with the time when the text has one. '' if unreadable. */
function isoDate(text: unknown, time?: unknown): string {
  const t = clean(text);
  let y = '';
  let m = '';
  let d = '';
  let clock = '';
  let hit = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
  if (hit) {
    [, y, m, d] = hit as unknown as string[];
    if (hit[4]) clock = `${pad(hit[4])}:${hit[5]}:${hit[6] ?? '00'}`;
  } else {
    hit = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(t);
    if (!hit) return '';
    m = hit[1]!;
    d = hit[2]!;
    y = hit[3]!.length === 2 ? `20${hit[3]}` : hit[3]!;
    if (hit[4]) clock = `${pad(hit[4])}:${hit[5]}:${hit[6] ?? '00'}`;
  }
  if (!clock && time) {
    const c = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(clean(time));
    if (c) clock = `${pad(c[1]!)}:${c[2]}:${c[3] ?? '00'}`;
  }
  const date = `${y}-${pad(m)}-${pad(d)}`;
  return clock ? `${date}T${clock}` : date;
}

/** A cell that only shows ####, as Excel writes when a column is too narrow. */
export const isHashes = (v: unknown) => /^#{2,}$/.test(clean(v));

const blank = (row: string[]) => row.every((c) => clean(c) === '');

/** Index of the first row (within the first `scan` rows) that satisfies `test`, or -1. */
function findRow(matrix: string[][], test: (row: string[]) => boolean, scan = matrix.length): number {
  for (let i = 0; i < Math.min(scan, matrix.length); i++) if (test(matrix[i] ?? [])) return i;
  return -1;
}

/** Column indexes by lower-cased header text. */
function columns(header: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  header.forEach((h, i) => { const k = lower(h); if (k && out[k] === undefined) out[k] = i; });
  return out;
}

function blankFill(n: number): Fill {
  return { n, date: '', symbol: '', action: '', qty: '', price: '', fees: '', assetClass: 'stock', optionType: '', strike: '', expiration: '', description: '' };
}

/** "ABCD 05/16/2025 1.00 C" (Schwab). */
function schwabOption(symbol: string) {
  const m = /^([A-Z0-9.]+)\s+(\d{2})\/(\d{2})\/(\d{4})\s+([\d.]+)\s+([CP])$/i.exec(clean(symbol));
  if (!m) return null;
  return { underlying: m[1]!.toUpperCase(), expiration: `${m[4]}-${m[2]}-${m[3]}`, strike: m[5]!, type: m[6]!.toUpperCase() === 'C' ? 'call' : 'put' };
}

/** "-SOFI261231P12" or "SOFI261231P12.5" (Fidelity). */
function fidelityOption(symbol: string) {
  const m = /^-?([A-Z.]+?)(\d{2})(\d{2})(\d{2})([CP])([\d.]+)$/i.exec(clean(symbol));
  if (!m) return null;
  return { underlying: m[1]!.toUpperCase(), expiration: `20${m[2]}-${m[3]}-${m[4]}`, strike: m[6]!, type: m[5]!.toUpperCase() === 'C' ? 'call' : 'put' };
}

/**
 * Expired-worthless options have no trade line. Close them with a buy (if the
 * position was short) or a sell (if long) at price 0, going by every other fill
 * of the same contract. Returns the fills that could be settled and how many could not.
 */
function settleExpired(fills: Fill[]): { fills: Fill[]; unresolved: number } {
  const net: Record<string, number> = {};
  const key = (f: Fill) => [f.symbol, f.expiration, f.strike, f.optionType].join('|');
  for (const f of fills) {
    if (f.expired) continue;
    const q = asNumber(f.qty);
    if (Number.isNaN(q)) continue;
    net[key(f)] = (net[key(f)] ?? 0) + (/^buy/i.test(f.action) ? q : /^sell/i.test(f.action) ? -q : 0);
  }
  let unresolved = 0;
  const out: Fill[] = [];
  for (const f of fills) {
    if (!f.expired) { out.push(f); continue; }
    const position = net[key(f)] ?? 0;
    if (position === 0) { unresolved += 1; continue; }
    out.push({ ...f, action: position < 0 ? 'Buy to Close' : 'Sell to Close', price: '0' });
  }
  return { fills: out, unresolved };
}

function finish(broker: BrokerId, label: string, fills: Fill[], skipped: number, notes: string[]): Recognized {
  const settled = settleExpired(fills);
  if (settled.unresolved) {
    skipped += settled.unresolved;
    notes.push(`${settled.unresolved} expired option${settled.unresolved === 1 ? '' : 's'} left out because the file has no matching trade for ${settled.unresolved === 1 ? 'it' : 'them'}.`);
  }
  const matrix: string[][] = [[...NORMAL_HEADERS]];
  const rowNumbers = [0];
  for (const f of settled.fills) {
    matrix.push([f.date, f.symbol, f.action, f.qty, f.price, f.fees, f.assetClass, f.optionType, f.strike, f.expiration, f.description]);
    rowNumbers.push(f.n);
  }
  return { broker, label, matrix, rowNumbers, skipped, notes };
}

const trimDesc = (v: unknown) => clean(v).replace(/\s+/g, ' ');

/* ===========================================================================
 * Schwab: Date, Action, Symbol, Description, Quantity, Price, Fees & Comm, Amount
 * ========================================================================= */

const SCHWAB_HEADER = ['date', 'action', 'symbol', 'description', 'quantity', 'price', 'fees & comm', 'amount'];

function parseSchwab(matrix: string[][], at: number): Recognized {
  const col = columns(matrix[at]!);
  const fills: Fill[] = [];
  const notes: string[] = [];
  let skipped = 0;
  let assigned = 0;

  for (let r = at + 1; r < matrix.length; r++) {
    const row = matrix[r]!;
    if (blank(row)) continue;
    const get = (name: string) => clean(row[col[name]!]);
    const action = get('action');
    const when = get('date');
    // The totals line at the bottom: "Transactions Total".
    if (!isoDate(when) && !isHashes(when)) continue;  // the "Transactions Total" line and other non-dated lines

    const buySell = /^(buy|sell)\b/i.test(action);
    const expired = /^expired$/i.test(action);
    if (/^(assigned|exchange or exercise)$/i.test(action)) { assigned += 1; skipped += 1; continue; }
    if (!buySell && !expired) { skipped += 1; continue; }

    // "05/19/2025 as of 05/16/2025": the trade happened on the "as of" day.
    const asOf = /\bas of\s+(\S+)/i.exec(when);
    const f = blankFill(r + 1);
    f.date = isoDate(asOf ? asOf[1] : when);
    const rawSymbol = get('symbol');
    const opt = schwabOption(rawSymbol);
    if (opt) {
      f.symbol = opt.underlying; f.assetClass = 'option'; f.optionType = opt.type; f.strike = opt.strike; f.expiration = opt.expiration;
    } else {
      f.symbol = rawSymbol.toUpperCase();
    }
    f.action = expired ? 'Expired' : action;
    f.expired = expired;
    f.qty = money(get('quantity'));
    f.price = money(get('price'));
    f.fees = money(get('fees & comm'));
    f.description = trimDesc(get('description'));
    fills.push(f);
  }
  if (assigned) notes.push(`${assigned} assignment${assigned === 1 ? '' : 's'} or exercise${assigned === 1 ? '' : 's'} left out. Add the share trade from them by hand if you want it counted.`);
  return finish('schwab', 'Charles Schwab', fills, skipped, notes);
}

/** Schwab's JSON export -> the same rows as the CSV. null when the text is not that file. */
export function schwabJsonToMatrix(text: string): string[][] | null {
  let data: unknown;
  try { data = JSON.parse(text); } catch { return null; }
  const list = (data as { BrokerageTransactions?: unknown })?.BrokerageTransactions;
  if (!Array.isArray(list)) return null;
  const header = ['Date', 'Action', 'Symbol', 'Description', 'Quantity', 'Price', 'Fees & Comm', 'Amount'];
  const rows = list.map((item) => header.map((h) => clean((item as Record<string, unknown>)?.[h])));
  return [header, ...rows];
}

/* ===========================================================================
 * Fidelity: Run Date, Action, Symbol, Description, Type, Price ($), Quantity,
 * Commission ($), Fees ($), Accrued Interest ($), Amount ($), Cash Balance ($), Settlement Date
 * ========================================================================= */

function parseFidelity(matrix: string[][], at: number): Recognized {
  const col = columns(matrix[at]!);
  const fills: Fill[] = [];
  const notes: string[] = [];
  let skipped = 0;
  let codeOnly = 0;
  let assigned = 0;

  for (let r = at + 1; r < matrix.length; r++) {
    const row = matrix[r]!;
    if (blank(row)) continue;
    const get = (name: string) => clean(row[col[name]!]);
    const date = isoDate(get('run date'));
    const action = get('action');
    if ((!date && !isHashes(get('run date'))) || !action) continue;  // disclaimer lines, "Date downloaded"

    const bought = /^you bought\b/i.test(action);
    const sold = /^you sold\b/i.test(action);
    const expired = /^expired\b/i.test(action);
    if (/^(assigned|exercised)\b/i.test(action)) { assigned += 1; skipped += 1; continue; }
    if (!bought && !sold && !expired) { skipped += 1; continue; }

    const f = blankFill(r + 1);
    f.date = date;
    let symbol = get('symbol');
    const opt = fidelityOption(symbol);
    if (opt) {
      f.symbol = opt.underlying; f.assetClass = 'option'; f.optionType = opt.type; f.strike = opt.strike; f.expiration = opt.expiration;
    } else {
      if (!symbol) {
        // "YOU BOUGHT SOME CO COM (74843N106) (Cash)": the last bracket that is not the account type.
        const groups = [...action.matchAll(/\(([^)]+)\)/g)].map((g) => g[1]!).filter((g) => !/^(cash|margin|shares|income|retirement)$/i.test(g));
        symbol = groups.length ? groups[groups.length - 1]!.trim() : '';
        if (symbol) codeOnly += 1;
      }
      f.symbol = symbol.toUpperCase();
    }
    if (expired) {
      f.expired = true;
      f.action = 'Expired';
    } else {
      const effect = /\bopening transaction\b/i.test(action) ? ' to Open' : /\bclosing transaction\b/i.test(action) ? ' to Close' : '';
      f.action = (bought ? 'Buy' : 'Sell') + (opt ? effect : '');
    }
    f.qty = money(get('quantity'));
    f.price = money(get('price ($)'));
    f.fees = feeSum(get('commission ($)'), get('fees ($)'));
    f.description = trimDesc(get('description'));
    fills.push(f);
  }
  if (codeOnly) notes.push(`${codeOnly} row${codeOnly === 1 ? ' has' : 's have'} no ticker in Fidelity's file, so ${codeOnly === 1 ? 'it uses' : 'they use'} Fidelity's code for the security instead.`);
  if (assigned) notes.push(`${assigned} assignment${assigned === 1 ? '' : 's'} or exercise${assigned === 1 ? '' : 's'} left out. Add the share trade from them by hand if you want it counted.`);
  return finish('fidelity', 'Fidelity', fills, skipped, notes);
}

/* ===========================================================================
 * thinkorswim desktop "Account Statement": several sections one after another.
 * "Account Trade History" holds the fills; "Cash Balance" holds the fees.
 * ========================================================================= */

/** End of the section that starts after `title`: the first blank row. */
function section(matrix: string[][], title: string): { header: string[]; rows: { n: number; cells: string[] }[] } | null {
  const at = findRow(matrix, (row) => clean(row[0]) === title && row.slice(1).every((c) => clean(c) === ''));
  if (at === -1) return null;
  const header = matrix[at + 1];
  if (!header) return null;
  const rows: { n: number; cells: string[] }[] = [];
  for (let r = at + 2; r < matrix.length && !blank(matrix[r]!); r++) rows.push({ n: r + 1, cells: matrix[r]! });
  return { header, rows };
}

/** "BOT +1 SPY 100 18 OCT 24 560 CALL @.50" -> pieces. */
function tosCashTrade(description: string) {
  const m = /^(BOT|SOLD)\s+([+-]?[\d,.]+)\s+(.+?)\s+@\s*([\d.,]+)\s*$/i.exec(clean(description));
  if (!m) return null;
  const buy = m[1]!.toUpperCase() === 'BOT';
  const what = m[3]!.trim();
  const o = /^([A-Z0-9.]+)(?:\s+\d+)?\s+(\d{1,2})\s+([A-Z]{3})\s+(\d{2})\s+([\d.]+)\s+(CALL|PUT)$/i.exec(what);
  return {
    buy,
    qty: money(m[2]),
    price: money(m[4]),
    symbol: (o ? o[1]! : what.split(/\s+/)[0]!).toUpperCase(),
    option: o ? { expiration: `20${o[4]}-${MONTHS[o[3]!.toUpperCase()] ?? '01'}-${pad(o[2]!)}`, strike: o[5]!, type: o[6]!.toLowerCase() } : null
  };
}

/** "18 OCT 24" -> "2024-10-18". */
function tosExpiry(text: string): string {
  const m = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{2})$/.exec(clean(text));
  return m ? `20${m[3]}-${MONTHS[m[2]!.toUpperCase()] ?? '01'}-${pad(m[1]!)}` : '';
}

function parseThinkorswim(matrix: string[][]): Recognized | null {
  const cash = section(matrix, 'Cash Balance');
  const cashCol = cash ? columns(cash.header) : {};

  // Fees from the Cash Balance lines, keyed by when the fill happened, how big it was and the symbol.
  const fees = new Map<string, number>();
  const cashLines: { n: number; date: string; trade: NonNullable<ReturnType<typeof tosCashTrade>>; fees: string }[] = [];
  if (cash) {
    for (const { n, cells } of cash.rows) {
      if (clean(cells[cashCol['type']!]).toUpperCase() !== 'TRD') continue;
      const trade = tosCashTrade(cells[cashCol['description']!] ?? '');
      if (!trade) continue;
      const date = isoDate(cells[cashCol['date']!], cells[cashCol['time']!]);
      const f = feeSum(cells[cashCol['misc fees']!], cells[cashCol['commissions & fees']!]);
      cashLines.push({ n, date, trade, fees: f });
      if (f) fees.set(`${date}|${trade.qty}|${trade.symbol}`, (fees.get(`${date}|${trade.qty}|${trade.symbol}`) ?? 0) + Number(f));
    }
  }

  const fills: Fill[] = [];
  const notes: string[] = [];
  const history = section(matrix, 'Account Trade History');
  if (history) {
    const col = columns(history.header);
    for (const { n, cells } of history.rows) {
      const get = (name: string) => clean(cells[col[name]!]);
      const date = isoDate(get('exec time'));
      const side = get('side').toUpperCase();
      if (!date || (side !== 'BUY' && side !== 'SELL')) continue;
      const f = blankFill(n);
      f.date = date;
      f.symbol = get('symbol').replace(/^="?|"$/g, '').toUpperCase();
      f.qty = money(get('qty'));
      f.price = money(get('price'));
      const kind = get('type').toUpperCase();
      const effect = /close/i.test(get('pos effect')) ? 'Close' : /open/i.test(get('pos effect')) ? 'Open' : '';
      if (kind === 'CALL' || kind === 'PUT') {
        f.assetClass = 'option'; f.optionType = kind.toLowerCase(); f.strike = money(get('strike')); f.expiration = tosExpiry(get('exp'));
        f.action = (side === 'BUY' ? 'Buy' : 'Sell') + (effect ? ` to ${effect}` : '');
      } else {
        f.assetClass = kind === 'STOCK' || kind === 'ETF' || !kind ? 'stock' : kind.toLowerCase();
        f.action = side === 'BUY' ? 'Buy' : 'Sell';
      }
      const k = `${date}|${f.qty}|${f.symbol}`;
      const fee = fees.get(k);
      if (fee !== undefined) { f.fees = fmt(fee); fees.delete(k); }
      f.description = [get('spread'), get('order type')].filter(Boolean).join(' ');
      fills.push(f);
    }
    return finish('thinkorswim', 'thinkorswim', fills, 0, notes);
  }

  // No fills section: read the buy/sold lines in Cash Balance instead.
  if (!cashLines.length) return null;
  for (const line of cashLines) {
    const f = blankFill(line.n);
    f.date = line.date;
    f.symbol = line.trade.symbol;
    f.action = line.trade.buy ? 'Buy' : 'Sell';
    f.qty = line.trade.qty;
    f.price = line.trade.price;
    f.fees = line.fees;
    if (line.trade.option) {
      f.assetClass = 'option'; f.optionType = line.trade.option.type; f.strike = line.trade.option.strike; f.expiration = line.trade.option.expiration;
    }
    fills.push(f);
  }
  notes.push('This file has no trade history section, so the trades were read from the cash balance lines.');
  return finish('thinkorswim', 'thinkorswim', fills, 0, notes);
}

/* ===========================================================================
 * Robinhood: Activity Date, Process Date, Settle Date, Instrument, Description,
 * Trans Code, Quantity, Price, Amount
 * ========================================================================= */

/** "SOFI 12/31/2026 Put $12.50" */
function robinhoodOption(description: string) {
  const m = /^([A-Z0-9.]+)\s+(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(Call|Put)\s+\$([\d.,]+)$/i.exec(clean(description));
  if (!m) return null;
  return { underlying: m[1]!.toUpperCase(), expiration: `${m[4]}-${pad(m[2]!)}-${pad(m[3]!)}`, strike: m[6]!.replace(/,/g, ''), type: m[5]!.toLowerCase() };
}

const ROBINHOOD_ACTIONS: Record<string, string> = {
  BUY: 'Buy', SELL: 'Sell', BTO: 'Buy to Open', STO: 'Sell to Open', BTC: 'Buy to Close', STC: 'Sell to Close'
};

function parseRobinhood(matrix: string[][], at: number): Recognized {
  const col = columns(matrix[at]!);
  const fills: Fill[] = [];
  const notes: string[] = [];
  let skipped = 0;
  let assigned = 0;

  for (let r = at + 1; r < matrix.length; r++) {
    const row = matrix[r]!;
    if (blank(row)) continue;
    const get = (name: string) => clean(row[col[name]!]);
    const when = get('activity date');
    if (!isoDate(when) && !isHashes(when)) continue;  // the disclaimer at the bottom
    const code = get('trans code').toUpperCase();
    if (/^(OASGN|OEXCS)$/.test(code)) { assigned += 1; skipped += 1; continue; }
    const expired = code === 'OEXP';
    const action = ROBINHOOD_ACTIONS[code];
    if (!action && !expired) { skipped += 1; continue; }

    const f = blankFill(r + 1);
    f.date = isoDate(when);
    const opt = robinhoodOption(get('description'));
    const ticker = get('instrument').toUpperCase();
    if (opt) {
      f.symbol = ticker || opt.underlying; f.assetClass = 'option'; f.optionType = opt.type; f.strike = opt.strike; f.expiration = opt.expiration;
    } else {
      f.symbol = ticker;
    }
    f.action = expired ? 'Expired' : action!;
    f.expired = expired;
    f.qty = money(get('quantity').replace(/[A-Za-z]/g, ''));
    f.price = money(get('price'));
    f.description = trimDesc(get('description'));
    // The statement has no fee column; whatever is left between quantity x price and the amount is the fee.
    const q = asNumber(f.qty);
    const p = asNumber(f.price);
    const amount = asNumber(money(get('amount')));
    if (!expired && !Number.isNaN(q) && !Number.isNaN(p) && !Number.isNaN(amount)) {
      const gross = q * p * (opt ? 100 : 1);
      const fee = Math.round(Math.abs(gross - amount) * 100) / 100;
      f.fees = fee > 0 && fee < gross ? fmt(fee) : '';
    }
    fills.push(f);
  }
  if (assigned) notes.push(`${assigned} assignment${assigned === 1 ? '' : 's'} or exercise${assigned === 1 ? '' : 's'} left out. Add the share trade from them by hand if you want it counted.`);
  return finish('robinhood', 'Robinhood', fills, skipped, notes);
}

/* ===========================================================================
 * Front door
 * ========================================================================= */

export function recognizeBroker(matrix: string[][]): Recognized | null {
  if (!matrix.length) return null;

  const schwab = findRow(matrix, (row) => {
    const names = row.map(lower);
    return SCHWAB_HEADER.every((h) => names.includes(h));
  }, 40);
  if (schwab !== -1) return parseSchwab(matrix, schwab);

  const fidelity = findRow(matrix, (row) => {
    const names = row.map(lower);
    return ['run date', 'action', 'symbol', 'settlement date', 'price ($)'].every((h) => names.includes(h));
  }, 40);
  if (fidelity !== -1) return parseFidelity(matrix, fidelity);

  const robinhood = findRow(matrix, (row) => {
    const names = row.map(lower);
    return ['activity date', 'trans code', 'instrument', 'description', 'amount'].every((h) => names.includes(h));
  }, 40);
  if (robinhood !== -1) return parseRobinhood(matrix, robinhood);

  const tos = findRow(matrix, (row) => /^account statement for\b/i.test(clean(row[0])), 5);
  if (tos !== -1) return parseThinkorswim(matrix);

  return null;
}
