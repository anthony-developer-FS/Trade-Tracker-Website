import { describe, expect, test } from 'vitest';
import { readSide } from './broker-side';

// Same cases as the server's parseSide / isNotTrade tests (tradelab-backend test/imports/parse.test.ts),
// so the page and the server agree on which rows are trades.
describe('readSide', () => {
  test.each([
    ['BOT', 'buy'], ['Bought', 'buy'], ['Buy to Open', 'buy'], ['STC', 'sell'], ['SLD', 'sell'], ['Sell Short', 'sell'], ['S', 'sell'],
    ['YOU BOUGHT VERSUS SYSTEMS INC COM NPV (POST REV... (VS) (Cash)', 'buy'],
    [' YOU SOLD THERIVA BIOLOGICS INC COM NEW (TOVX) (Cash)', 'sell'],
    ['YOU SOLD SHORT SALE GAMESTOP (GME) (Short)', 'sell'],
    ['BOT +100 AAPL @150.25', 'buy'], ['SOLD -100 AAPL @151', 'sell'],
    ['Bought To Cover', 'buy'], ['Market Buy', 'buy'], ['Limit Sell', 'sell'], ['BUY_TO_OPEN', 'buy'], ['Purchased', 'buy'], ['Short Sale', 'sell']
  ])('%s is a %s', (text, side) => expect(readSide(text)).toBe(side));

  test.each([
    'REINVESTMENT FIDELITY TREASURY MONEY MARKET FUND (FZFXX) (Cash)',
    'DIVIDEND RECEIVED FIDELITY TREASURY MONEY MARKET FUND (FZFXX) (Cash)',
    'DIVIDEND RECEIVED BUY-RITE HOLDINGS (BUYR) (Cash)',
    'Qualified Dividend', 'INTEREST EARNED', 'Electronic Funds Transfer Received (Cash)', 'Journal', 'MoneyLink Deposit', 'Foreign Tax Paid', 'CDIV', 'ACH'
  ])('%s is not a trade', (text) => expect(readSide(text)).toBe('not_trade'));

  test.each(['Gibberish', 'Open', 'Close', ''])('%s is unknown', (text) => expect(readSide(text)).toBeNull());
});
