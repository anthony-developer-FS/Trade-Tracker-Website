import { describe, expect, it } from 'vitest';
import { DEFAULT_APP_PATH, afterLoginPath, forgetLastPage, rememberLastPage, safeNextPath } from './helpers.ts';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data
  };
}

describe('safeNextPath', () => {
  it('keeps a path on this site', () => {
    expect(safeNextPath('/app/add-trade/')).toBe('/app/add-trade/');
  });
  it.each(['https://example.com', '//example.com', '/\\example.com', 'javascript:alert(1)', '', null, undefined])(
    'refuses %s',
    (next) => {
      expect(safeNextPath(next as string | null | undefined)).toBe(DEFAULT_APP_PATH);
    }
  );
});

describe('afterLoginPath', () => {
  it('returns to the app page the user logged out from', () => {
    const storage = memoryStorage();
    rememberLastPage(storage, '/app/add-trade/');
    expect(afterLoginPath(null, storage)).toBe('/app/add-trade/');
  });

  it('keeps the query string of the remembered page', () => {
    const storage = memoryStorage();
    rememberLastPage(storage, '/app/trades/?account=2');
    expect(afterLoginPath(null, storage)).toBe('/app/trades/?account=2');
  });

  it('prefers ?next= over the remembered page', () => {
    const storage = memoryStorage();
    rememberLastPage(storage, '/app/add-trade/');
    expect(afterLoginPath('/app/import/', storage)).toBe('/app/import/');
  });

  it('never leaves the site, even with a page remembered', () => {
    const storage = memoryStorage();
    rememberLastPage(storage, '/app/add-trade/');
    expect(afterLoginPath('https://example.com', storage)).toBe(DEFAULT_APP_PATH);
  });

  it('ignores an unsafe remembered value', () => {
    const storage = memoryStorage();
    storage.setItem('tradelab-last-page', 'https://example.com');
    expect(afterLoginPath(null, storage)).toBe(DEFAULT_APP_PATH);
  });

  it('only remembers app pages', () => {
    const storage = memoryStorage();
    rememberLastPage(storage, '/');
    rememberLastPage(storage, '/login/');
    expect(afterLoginPath(null, storage)).toBe(DEFAULT_APP_PATH);
  });

  it('opens the trade log once the remembered page is used up', () => {
    const storage = memoryStorage();
    rememberLastPage(storage, '/app/add-trade/');
    forgetLastPage(storage);
    expect(afterLoginPath(null, storage)).toBe(DEFAULT_APP_PATH);
  });

  it('works without storage (blocked in private mode)', () => {
    rememberLastPage(null, '/app/add-trade/');
    expect(afterLoginPath(null, null)).toBe(DEFAULT_APP_PATH);
  });
});
