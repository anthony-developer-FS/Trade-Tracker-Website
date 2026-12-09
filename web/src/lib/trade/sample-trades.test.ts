import { describe, expect, test } from 'vitest';
import { logRowView, logTotals, marketCounts, shouldShowSamples, type LogRow } from './sample-trades';

const row = (over: Partial<LogRow> = {}): LogRow => ({
  id: 't1', trade_date: '2026-12-02', status: 'closed', direction: 'long', asset_class: 'stock', symbol: 'AAPL',
  underlying_symbol: null, option_type: null, strike: null, expiration_date: null, quantity: 100,
  avg_entry_price: 225, avg_exit_price: 266, net_pnl: 4100, fees: 0, r_multiple: 41, setup_name: null,
  tag_names: ['Followed plan'], broker_account_id: null, ...over
});

describe('shouldShowSamples', () => {
  test('only with no real trades and not dismissed on the server', () => {
    expect(shouldShowSamples({ realTradeCount: 0, dismissed: false })).toBe(true);
    expect(shouldShowSamples({ realTradeCount: 1, dismissed: false })).toBe(false);
    expect(shouldShowSamples({ realTradeCount: 0, dismissed: true })).toBe(false);
  });
});

describe('logTotals', () => {
  test('sums the server numbers for closed trades', () => {
    const totals = logTotals([
      row({ net_pnl: 300, fees: 2 }),
      row({ id: 't2', net_pnl: -100, fees: 1 }),
      row({ id: 't3', status: 'open', net_pnl: null, fees: 0.5 })
    ]);
    expect(totals).toEqual({ count: 3, netPnl: 200, winRate: 0.5, profitFactor: 3, fees: 3.5 });
  });

  test('numeric strings from the API count as numbers', () => {
    const totals = logTotals([row({ net_pnl: '10.5' as unknown as number, fees: '1' as unknown as number })]);
    expect(totals.netPnl).toBe(10.5);
    expect(totals.fees).toBe(1);
  });

  test('no closed trades gives null rates', () => {
    expect(logTotals([])).toEqual({ count: 0, netPnl: 0, winRate: null, profitFactor: null, fees: 0 });
  });

  test('no losers gives null profit factor', () => {
    expect(logTotals([row({ net_pnl: 5 })]).profitFactor).toBeNull();
  });
});

describe('marketCounts', () => {
  test('counts each market and all', () => {
    expect(marketCounts([row(), row({ asset_class: 'option' }), row({ asset_class: 'option' })]))
      .toEqual({ all: 3, stock: 1, option: 2, future: 0, crypto: 0 });
  });
});

describe('logRowView', () => {
  test('formats a closed long stock trade', () => {
    expect(logRowView(row())).toEqual({
      id: 't1', date: '2026-12-02', dateLabel: 'Dec 2', symbol: 'AAPL', market: 'Stocks',
      direction: 'Long', directionClass: 'side--long', quantity: '100', entry: '$225.00', exit: '$266.00',
      pnl: '+$4,100.00', pnlClass: 'text-gain', r: '41.00R', setup: '—', tags: ['Followed plan'],
      status: 'Closed', open: false, incomplete: false, missingLabel: 'Needs details', paired: false
    });
  });

  test('labels an option with strike, type and expiry, and a loss', () => {
    const view = logRowView(row({ asset_class: 'option', symbol: 'TSLA', underlying_symbol: 'TSLA', option_type: 'put', strike: 260,
      expiration_date: '2026-11-20', net_pnl: -170, direction: 'short', status: 'open' }));
    expect(view.symbol).toBe('TSLA 260P Nov 20');
    expect(view.market).toBe('Options');
    expect(view.pnlClass).toBe('text-loss');
    expect(view.directionClass).toBe('side--short');
    expect(view.status).toBe('Open');
    expect(view.open).toBe(true);
  });
});

describe('rows that need details', () => {
  const base = {
    id: 'x', trade_date: '2026-11-02', status: 'open', direction: 'long', asset_class: 'stock', symbol: 'TSLA', underlying_symbol: null,
    option_type: null, strike: null, expiration_date: null, quantity: null, avg_entry_price: 250, avg_exit_price: null, net_pnl: null,
    fees: null, r_multiple: null, setup_name: null, tag_names: [], broker_account_id: null
  };

  test('are flagged with what is missing', () => {
    const v = logRowView({ ...base, incomplete: true, missing: ['quantity'] });
    expect(v.incomplete).toBe(true);
    expect(v.missingLabel).toBe('Needs quantity');
    expect(logRowView({ ...base, incomplete: true, missing: ['price', 'quantity'] }).missingLabel).toBe('Needs quantity and price');
    expect(logRowView({ ...base, incomplete: true, missing: [] }).missingLabel).toBe('Needs details');
  });

  test('ordinary and paired rows', () => {
    expect(logRowView(base).incomplete).toBe(false);
    expect(logRowView({ ...base, paired: true }).paired).toBe(true);
  });

  test('count in the trade total but not in P&L or win rate', () => {
    const closed = { ...base, id: 'c', status: 'closed', net_pnl: 100, quantity: 10 };
    const t = logTotals([closed, { ...base, incomplete: true, missing: ['quantity'] }]);
    expect(t.count).toBe(2);
    expect(t.netPnl).toBe(100);
    expect(t.winRate).toBe(1);
  });
});
