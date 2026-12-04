import { describe, expect, test, vi } from 'vitest';
import { createImportsApi } from './imports-core';
import { ApiError, type Api } from './http';

const preview = {
  status: 'preview',
  summary: { rows_read: 2, rows_valid: 2, rows_with_errors: 0, duplicates: 0, fills: 2, trades: 1, trades_open: 0 },
  trade_limit: { used: 0, limit: 150, would_create: 1, ok: true },
  row_errors: [],
  issues: []
};

function apiReturning(fn: (...args: unknown[]) => unknown) {
  const request = vi.fn(async (...args: unknown[]) => fn(...args));
  return { api: { connected: true, request } as unknown as Api, request };
}

describe('imports over the API', () => {
  test('previewImport posts mode preview with the decisions', async () => {
    const { api, request } = apiReturning(() => preview);
    const result = await createImportsApi(api).previewImport({ kind: 'trade_import' }, { a: 'skip' });
    expect(result).toEqual({ status: 'preview', preview });
    expect(request).toHaveBeenCalledWith('POST', '/imports', {
      json: { kind: 'trade_import', mode: 'preview', decisions: { a: 'skip' } }
    });
  });

  test('commitImport returns the saved import', async () => {
    const saved = { status: 'ok', id: 'imp1', summary: preview.summary, row_errors: [], review: { overlaps: [] }, warnings: [] };
    const { api } = apiReturning(() => saved);
    expect(await createImportsApi(api).commitImport({}, {}, null)).toEqual({ status: 'ok', result: saved });
  });

  test('commitImport sends the original file as multipart', async () => {
    const { api, request } = apiReturning(() => ({ status: 'ok', id: 'imp1', review: { overlaps: [] } }));
    const file = new File(['a,b'], 'trades.csv', { type: 'text/csv' });
    await createImportsApi(api).commitImport({ kind: 'trade_import' }, {}, file);
    const form = (request.mock.calls[0] as unknown as [string, string, { form: FormData }])[2].form;
    expect(JSON.parse(form.get('payload') as string)).toEqual({ kind: 'trade_import', mode: 'commit', decisions: {} });
    expect((form.get('file') as File).name).toBe('trades.csv');
  });

  test('commitImport turns 409 confirmation_required into a fresh preview to answer', async () => {
    const { api } = apiReturning(() => {
      throw new ApiError(409, 'confirmation_required', 'Answer the questions first.', { ...preview, error: 'confirmation_required' });
    });
    const result = await createImportsApi(api).commitImport({}, {}, null);
    expect(result.status).toBe('needs_confirmation');
    if (result.status === 'needs_confirmation') expect(result.preview.summary.trades).toBe(1);
  });

  test('suggestMapping posts broker and headers', async () => {
    const { api, request } = apiReturning(() => ({ mapping: { symbol: 'Symbol' }, template_name: 'Schwab' }));
    expect(await createImportsApi(api).suggestMapping('schwab', ['Symbol'])).toEqual({
      mapping: { symbol: 'Symbol' },
      template_name: 'Schwab'
    });
    expect(request).toHaveBeenCalledWith('POST', '/imports/suggest-mapping', { json: { broker: 'schwab', headers: ['Symbol'] } });
  });

  test('getImportReview reads the overlaps', async () => {
    const { api, request } = apiReturning(() => ({ overlaps: [{ trade_id: 't' }] }));
    expect(await createImportsApi(api).getImportReview('imp 1')).toEqual({ overlaps: [{ trade_id: 't' }] });
    expect(request).toHaveBeenCalledWith('GET', '/imports/imp%201/review');
  });

  test('without an API URL every call reports not_connected', async () => {
    const api = { connected: false, request: vi.fn() } as unknown as Api;
    const imports = createImportsApi(api);
    expect(await imports.previewImport({}, {})).toEqual({ status: 'not_connected' });
    expect(await imports.commitImport({}, {}, null)).toEqual({ status: 'not_connected' });
    expect(await imports.suggestMapping('schwab', [])).toEqual({ mapping: null, template_name: null });
  });
});
