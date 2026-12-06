/**
 * Reading the buy/sell cell of a broker export.
 * Keep these word lists the same as the server's (tradelab-backend src/imports/parse.ts:
 * parseSide and isNotTrade), so the import page leaves out exactly the rows the server would refuse.
 */

export type SideReading = 'buy' | 'sell' | 'not_trade' | null;

const BUY_WORDS = new Set(['buy', 'bought', 'bot', 'b', 'bto', 'btc', 'buytoopen', 'buytoclose', 'buytocover', 'boughttocover', 'cover', 'long', 'purchase', 'purchased']);
const SELL_WORDS = new Set(['sell', 'sold', 'sld', 's', 'sto', 'stc', 'selltoopen', 'selltoclose', 'sellshort', 'soldshort', 'short', 'shortsale', 'ss', 'sale']);

/** Words some brokers put in front of the action ("YOU BOUGHT", "Market Buy"). */
const LEAD_WORDS = new Set(['you', 'we', 'i', 'order', 'trade', 'market', 'limit', 'stop', 'mkt', 'lmt']);

/** Words that mark a cash or corporate-action row, not a trade. */
const NOT_TRADE_WORDS = new Set([
  'dividend', 'dividends', 'div', 'cdiv', 'reinvestment', 'reinvest', 'reinvested', 'interest', 'int',
  'deposit', 'withdrawal', 'withdraw', 'transfer', 'journal', 'journaled', 'wire', 'ach', 'moneylink',
  'fee', 'fees', 'tax', 'withholding', 'split', 'lieu', 'contribution', 'distribution', 'adjustment',
  'merger', 'spinoff', 'conversion', 'rebate', 'credit', 'debit', 'eft'
]);

const words = (text: string) => text.toLowerCase().split(/[^a-z]+/).filter(Boolean);

function sideOfWord(w: string): 'buy' | 'sell' | null {
  if (BUY_WORDS.has(w)) return 'buy';
  if (SELL_WORDS.has(w)) return 'sell';
  return null;
}

function side(text: string): 'buy' | 'sell' | null {
  const joined = text.toLowerCase().replace(/[^a-z]/g, '');
  const whole = sideOfWord(joined);
  if (whole) return whole;
  if (/^(buy|bought)/.test(joined)) return 'buy';
  if (/^(sell|sold)/.test(joined)) return 'sell';
  const list = words(text);
  let i = 0;
  while (i < list.length && LEAD_WORDS.has(list[i]!)) i++;
  const first = list[i];
  if (!first || first.length < 2) return null;
  return sideOfWord(first);
}

/**
 * "BOT", "Sell Short" or a broker sentence such as "YOU BOUGHT VERSUS SYSTEMS (VS) (Cash)" -> buy or sell.
 * A dividend, reinvestment, interest, transfer or fee row -> not_trade. Anything else -> null.
 */
export function readSide(text: string | null | undefined): SideReading {
  if (text == null) return null;
  const s = String(text);
  const found = side(s);
  if (found) return found;
  return words(s).slice(0, 3).some((w) => NOT_TRADE_WORDS.has(w)) ? 'not_trade' : null;
}
