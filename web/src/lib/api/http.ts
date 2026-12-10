/**
 * The HTTP client for TradeLab's API. Pure: the base URL, the token source and
 * fetch are passed in, so it can be tested without a browser. The app's own
 * instance is in connection.ts.
 *
 * Every error becomes an ApiError whose message the user can read. The server
 * sends `{ error, message, ...extra }`; `extra` (fields, limit, a preview body)
 * is kept on `body`.
 */

export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string> | null;
  limit: string | null;
  body: Record<string, unknown> | null;

  constructor(status: number, code: string, message: string, body: Record<string, unknown> | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.body = body;
    this.fields = body && typeof body.fields === 'object' && body.fields ? (body.fields as Record<string, string>) : null;
    this.limit = body && typeof body.limit === 'string' ? body.limit : null;
  }
}

export type RequestOptions = { json?: unknown; form?: FormData; signal?: AbortSignal };

export type Api = {
  /** False when no API URL is configured; callers then report `not_connected`. */
  connected: boolean;
  request<T = unknown>(method: string, path: string, options?: RequestOptions): Promise<T>;
  /** GETs a file (an export). Errors become ApiError like request(). Absent in test stand-ins. */
  download?(path: string): Promise<{ blob: Blob; filename: string }>;
};

export function createApi(config: {
  baseUrl: string | null | undefined;
  getToken: () => Promise<string | null>;
  fetch?: typeof fetch;
}): Api {
  const base = (config.baseUrl ?? '').trim().replace(/\/+$/, '');
  const doFetch = config.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const token = await config.getToken();
    if (!token) throw new ApiError(401, 'unauthorized', 'Your session has ended. Log in again to continue.');

    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
    let body: BodyInit | undefined;
    if (options.form) body = options.form;
    else if (options.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.json);
    }

    let response: Response;
    try {
      response = await doFetch(base + path, { method, headers, body, signal: options.signal });
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') throw error;
      throw new ApiError(0, 'network', 'Could not reach TradeLab. Check your connection and try again.');
    }

    let data: Record<string, unknown> | null = null;
    try {
      const text = await response.text();
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (response.ok) return data as T;

    if (data && typeof data.error === 'string') {
      const message = typeof data.message === 'string' && data.message ? data.message : 'Something went wrong. Try again.';
      throw new ApiError(response.status, data.error, message, data);
    }
    if (response.status === 401) {
      throw new ApiError(401, 'unauthorized', 'Your session has ended. Log in again to continue.');
    }
    throw new ApiError(response.status, 'server_error', 'TradeLab had a problem on its side. Try again in a moment.');
  }

  async function download(path: string): Promise<{ blob: Blob; filename: string }> {
    const token = await config.getToken();
    if (!token) throw new ApiError(401, 'unauthorized', 'Your session has ended. Log in again to continue.');
    let response: Response;
    try {
      response = await doFetch(base + path, { method: 'GET', headers: { Authorization: `Bearer ${token}` } });
    } catch {
      throw new ApiError(0, 'network', 'Could not reach TradeLab. Check your connection and try again.');
    }
    if (!response.ok) {
      let data: Record<string, unknown> | null = null;
      try {
        data = JSON.parse(await response.text());
      } catch {
        data = null;
      }
      if (data && typeof data.error === 'string') {
        throw new ApiError(response.status, data.error, typeof data.message === 'string' ? data.message : 'Something went wrong. Try again.', data);
      }
      if (response.status === 401) throw new ApiError(401, 'unauthorized', 'Your session has ended. Log in again to continue.');
      throw new ApiError(response.status, 'server_error', 'TradeLab had a problem on its side. Try again in a moment.');
    }
    const match = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '');
    return { blob: await response.blob(), filename: match?.[1] ?? 'tradelab-export' };
  }

  return { connected: base !== '', request, download };
}
