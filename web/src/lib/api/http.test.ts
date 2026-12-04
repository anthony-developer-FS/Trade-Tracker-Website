import { describe, expect, test, vi } from 'vitest';
import { ApiError, createApi } from './http';

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () =>
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' }
    })
  );
}

describe('createApi', () => {
  test('sends JSON with the bearer token and returns the parsed body', async () => {
    const fetch = fakeFetch(200, { status: 'ok', id: 't1' });
    const api = createApi({ baseUrl: 'https://api.test/', getToken: async () => 'tok', fetch });
    expect(await api.request('POST', '/trades', { json: { a: 1 } })).toEqual({ status: 'ok', id: 't1' });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.test/trades');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(init.body).toBe('{"a":1}');
  });

  test('sends FormData without setting a content type', async () => {
    const fetch = fakeFetch(200, { status: 'ok' });
    const api = createApi({ baseUrl: 'https://api.test', getToken: async () => 'tok', fetch });
    const form = new FormData();
    form.append('payload', '{}');
    await api.request('POST', '/trades', { form });
    const init = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init.body).toBe(form);
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });

  test('turns an error body into an ApiError with code, fields and limit', async () => {
    const api = createApi({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetch: fakeFetch(409, { error: 'limit_reached', message: 'Your plan allows 2 accounts.', limit: 'accounts' })
    });
    const error = (await api.request('POST', '/accounts', { json: {} }).catch((e: unknown) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'limit_reached', limit: 'accounts', message: 'Your plan allows 2 accounts.' });
  });

  test('keeps field messages from invalid_payload', async () => {
    const api = createApi({
      baseUrl: 'https://api.test',
      getToken: async () => 'tok',
      fetch: fakeFetch(400, { error: 'invalid_payload', message: 'Bad name.', fields: { name: 'Too long.' } })
    });
    const error = (await api.request('POST', '/accounts', { json: {} }).catch((e: unknown) => e)) as ApiError;
    expect(error.fields).toEqual({ name: 'Too long.' });
  });

  test('a body that is not JSON still gives a readable error', async () => {
    const fetch = vi.fn(async () => new Response('Bad gateway', { status: 502 }));
    const api = createApi({ baseUrl: 'https://api.test', getToken: async () => 'tok', fetch });
    const error = (await api.request('GET', '/usage').catch((e: unknown) => e)) as ApiError;
    expect(error).toMatchObject({ status: 502, code: 'server_error' });
    expect(error.message).toMatch(/try again/i);
  });

  test('a network failure becomes a no-connection ApiError', async () => {
    const fetch = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    const api = createApi({ baseUrl: 'https://api.test', getToken: async () => 'tok', fetch });
    const error = (await api.request('GET', '/usage').catch((e: unknown) => e)) as ApiError;
    expect(error).toMatchObject({ status: 0, code: 'network' });
  });

  test('no signed-in session gives an unauthorized ApiError without calling the server', async () => {
    const fetch = fakeFetch(200, {});
    const api = createApi({ baseUrl: 'https://api.test', getToken: async () => null, fetch });
    const error = (await api.request('GET', '/usage').catch((e: unknown) => e)) as ApiError;
    expect(error).toMatchObject({ status: 401, code: 'unauthorized' });
    expect(fetch).not.toHaveBeenCalled();
  });

  test('connected is false without a base URL', () => {
    expect(createApi({ baseUrl: '', getToken: async () => 'tok' }).connected).toBe(false);
    expect(createApi({ baseUrl: 'https://api.test', getToken: async () => 'tok' }).connected).toBe(true);
  });
});
