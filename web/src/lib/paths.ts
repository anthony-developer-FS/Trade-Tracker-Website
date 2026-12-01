import { resolve } from '$app/paths';

/**
 * Helpers for paths that are only known at run time (for example ?next=).
 * Fixed links use resolve('/login/') from '$app/paths' directly.
 */

/** The base path the site is served from: '' on its own domain, '/repo-name' on a GitHub Pages project site. */
export function basePath(): string {
  return resolve('/(site)').replace(/\/$/, '');
}

/** Turns a site path like '/app/trades' into a URL path that includes the base path. */
export function withBase(path: string): string {
  return basePath() + path;
}

/** The reverse: removes the base path from a URL pathname. */
export function withoutBase(pathname: string): string {
  const base = basePath();
  return base && pathname.startsWith(base) ? pathname.slice(base.length) || '/' : pathname;
}
