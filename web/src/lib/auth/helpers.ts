/** Small, framework-free helpers for the auth pages. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const DEFAULT_APP_PATH = '/app/trades';

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

/**
 * Where to go after logging in. Only paths on this site are accepted, so
 * ?next= can't be used to send someone to another website.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (
    next &&
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !next.includes('\\') &&
    !/^[a-z][a-z0-9+.-]*:/i.test(next)
  ) {
    return next;
  }
  return DEFAULT_APP_PATH;
}

/**
 * The app page a user logged out from, kept for this browser tab only, so
 * logging back in returns them there. ?next= (set by the page guard) wins.
 */
const LAST_PAGE_KEY = 'tradelab-last-page';

type PageStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null | undefined;

export function rememberLastPage(storage: PageStore, path: string): void {
  if (!storage || !path.startsWith('/app/') || safeNextPath(path) !== path) return;
  try {
    storage.setItem(LAST_PAGE_KEY, path);
  } catch {
    // storage full or blocked: login then opens the trade log
  }
}

export function forgetLastPage(storage: PageStore): void {
  try {
    storage?.removeItem(LAST_PAGE_KEY);
  } catch {
    // nothing to forget
  }
}

/** Where to go after logging in: ?next=, else the page logged out from, else the trade log. */
export function afterLoginPath(next: string | null | undefined, storage: PageStore): string {
  if (next) return safeNextPath(next);
  let last: string | null = null;
  try {
    last = storage?.getItem(LAST_PAGE_KEY) ?? null;
  } catch {
    last = null;
  }
  return safeNextPath(last);
}

interface AuthErrorLike {
  name?: string;
  code?: string;
  status?: number;
  message?: string;
}

/** Turns a Supabase Auth error into a sentence for the user. */
export function errorMessage(error: unknown): string {
  if (!error) return '';
  const { name, code = '', status, message = '' } = error as AuthErrorLike;
  const lower = message.toLowerCase();

  if (name === 'AuthRetryableFetchError' || lower.includes('failed to fetch')) {
    return "We can't reach the server. Check your connection and try again.";
  }
  if (status === 429 || code.includes('rate_limit') || lower.includes('rate limit')) {
    return 'Too many attempts. Wait a few minutes and try again.';
  }
  if (code === 'email_not_confirmed' || lower.includes('email not confirmed')) {
    return 'Confirm your email first. Open the link we sent you, then log in.';
  }
  if (code === 'invalid_credentials' || lower.includes('invalid login credentials')) {
    return "That email and password don't match. Try again or reset your password.";
  }
  if (code === 'user_already_exists' || code === 'email_exists' || lower.includes('already registered')) {
    return 'An account with that email already exists. Try logging in instead.';
  }
  if (code === 'weak_password' || lower.includes('password should')) {
    return message;
  }
  if (code === 'same_password') {
    return 'Choose a password different from your current one.';
  }
  return message || 'Something went wrong. Please try again.';
}

export function displayName(user: { email?: string; user_metadata?: Record<string, unknown> }): string {
  const meta = user.user_metadata ?? {};
  const name = (meta.full_name as string) || (meta.name as string);
  return name || (user.email ?? '').split('@')[0];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : '';
  return (first + last).toUpperCase();
}
