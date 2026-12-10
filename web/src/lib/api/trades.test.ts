import { describe, expect, test, vi } from 'vitest';
import { createTradesApi } from './trades-core';
import type { Api } from './http';

function fakeApi(result: unknown) {
  const request = vi.fn(async () => result);
  return { api: { connected: true, request } as unknown as Api, request };
}

describe('submitTrade', () => {
  test('sends JSON when there are no screenshots', async () => {
    const { api, request } = fakeApi({ status: 'ok', id: 't1' });
    expect(await createTradesApi(api).submitTrade({ kind: 'manual_trade' }, [])).toEqual({ status: 'ok', id: 't1' });
    expect(request).toHaveBeenCalledWith('POST', '/trades', { json: { kind: 'manual_trade' } });
  });

  test('sends multipart with the payload and each screenshot', async () => {
    const { api, request } = fakeApi({ status: 'ok', id: 't1' });
    const shot = new File(['x'], 'chart.png', { type: 'image/png' });
    await createTradesApi(api).submitTrade({ kind: 'manual_trade' }, [shot]);
    const form = (request.mock.calls[0] as unknown as [string, string, { form: FormData }])[2].form;
    expect(form.get('payload')).toBe('{"kind":"manual_trade"}');
    expect((form.getAll('screenshots')[0] as File).name).toBe('chart.png');
  });

  test('reports not_connected without an API URL', async () => {
    const api = { connected: false, request: vi.fn() } as unknown as Api;
    expect(await createTradesApi(api).submitTrade({}, [])).toEqual({ status: 'not_connected' });
    expect(api.request).not.toHaveBeenCalled();
  });
});

describe('getTrade and deleteTrade', () => {
  test('getTrade asks for the trade in the given time zone', async () => {
    const { api, request } = fakeApi({ id: 't 1', fills: [] });
    expect(await createTradesApi(api).getTrade('t 1', 'America/Phoenix')).toEqual({ id: 't 1', fills: [] });
    expect(request).toHaveBeenCalledWith('GET', '/trades/t%201?time_zone=America%2FPhoenix');
  });

  test('deleteTrade deletes by id', async () => {
    const { api, request } = fakeApi({ status: 'ok' });
    await createTradesApi(api).deleteTrade('t1');
    expect(request).toHaveBeenCalledWith('DELETE', '/trades/t1');
  });

  test('without an API URL getTrade returns null', async () => {
    const api = { connected: false, request: vi.fn() } as unknown as Api;
    expect(await createTradesApi(api).getTrade('t1', 'UTC')).toBeNull();
  });
});

describe('listTrades', () => {
  test('asks for one page and passes the cursor', async () => {
    const { api, request } = fakeApi({ trades: [{ id: 'a' }], next_cursor: 'c2' });
    expect(await createTradesApi(api).listTrades({ limit: 200, cursor: 'c 1' })).toEqual({ trades: [{ id: 'a' }], next_cursor: 'c2' });
    expect(request).toHaveBeenCalledWith('GET', '/trades?limit=200&cursor=c%201');
  });

  test('listAllTrades follows next_cursor until the end', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce({ trades: [{ id: 'a' }], next_cursor: 'c2' })
      .mockResolvedValueOnce({ trades: [{ id: 'b' }], next_cursor: null });
    const api = { connected: true, request } as unknown as Api;
    expect(await createTradesApi(api).listAllTrades()).toEqual([{ id: 'a' }, { id: 'b' }]);
    expect(request).toHaveBeenNthCalledWith(1, 'GET', '/trades?limit=200');
    expect(request).toHaveBeenNthCalledWith(2, 'GET', '/trades?limit=200&cursor=c2');
  });

  test('without an API URL listAllTrades returns null', async () => {
    const api = { connected: false, request: vi.fn() } as unknown as Api;
    expect(await createTradesApi(api).listAllTrades()).toBeNull();
  });
});

describe('sample trades state', () => {
  test('sampleTradesDismissed reads the server flag', async () => {
    const { api, request } = fakeApi({ dismissed: true });
    expect(await createTradesApi(api).sampleTradesDismissed()).toBe(true);
    expect(request).toHaveBeenCalledWith('GET', '/me/sample-trades');
  });

  test('dismissSampleTrades posts to the server', async () => {
    const { api, request } = fakeApi({ dismissed: true });
    await createTradesApi(api).dismissSampleTrades();
    expect(request).toHaveBeenCalledWith('POST', '/me/sample-trades/dismiss');
  });
});

describe('pairing', () => {
  test('previewPair asks for a preview without saving', async () => {
    const preview = { status: 'preview', can_pair: true, bought: 100, sold: 100 };
    const { api, request } = fakeApi(preview);
    expect(await createTradesApi(api).previewPair(['a', 'b'])).toEqual(preview);
    expect(request).toHaveBeenCalledWith('POST', '/trades/pair', { json: { trade_ids: ['a', 'b'], mode: 'preview' } });
  });

  test('pairTrades commits', async () => {
    const { api, request } = fakeApi({ status: 'ok', trade_id: 'a', remainder_trade_id: null });
    expect((await createTradesApi(api).pairTrades(['a', 'b'])).trade_id).toBe('a');
    expect(request).toHaveBeenCalledWith('POST', '/trades/pair', { json: { trade_ids: ['a', 'b'], mode: 'commit' } });
  });

  test('unpairTrade posts to the trade', async () => {
    const { api, request } = fakeApi({ status: 'ok', trade_ids: ['a', 'b'] });
    expect(await createTradesApi(api).unpairTrade('t 1')).toEqual({ status: 'ok', trade_ids: ['a', 'b'] });
    expect(request).toHaveBeenCalledWith('POST', '/trades/t%201/unpair');
  });
});

describe('trade log page and bulk actions', () => {
  test('listLogPage sends the query and returns the page', async () => {
    const { api, request } = fakeApi({ trades: [], total: 0 });
    await createTradesApi(api).listLogPage({ limit: '25', offset: '0', q: 'es mini' });
    expect(request).toHaveBeenCalledWith('GET', '/trades?limit=25&offset=0&q=es%20mini');
  });
  test('listLogPage is null without an API', async () => {
    const api = { connected: false, request: vi.fn() } as unknown as Api;
    expect(await createTradesApi(api).listLogPage({})).toBeNull();
  });
  test('bulk delete and bulk tag post the ids', async () => {
    const { api, request } = fakeApi({ status: 'ok' });
    await createTradesApi(api).bulkDeleteTrades(['a', 'b']);
    expect(request).toHaveBeenCalledWith('POST', '/trades/bulk-delete', { json: { trade_ids: ['a', 'b'] } });
    await createTradesApi(api).bulkTagTrades(['a'], 'FOMO');
    expect(request).toHaveBeenCalledWith('POST', '/trades/bulk-tag', { json: { trade_ids: ['a'], tag: 'FOMO' } });
  });
});
