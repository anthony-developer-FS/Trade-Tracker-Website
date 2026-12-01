import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { browser } from '$app/env';
import { PUBLIC_SUPABASE_URL as url, PUBLIC_SUPABASE_ANON_KEY as anonKey } from '$app/env/public';
import { configProblem } from './config';

/**
 * The one shared Supabase client. Browser only: the site is static, so the
 * server never holds a session.
 *
 * Settings come from PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY at build
 * time (see web/.env.example), which keeps the code the same on any host.
 * If they are missing, still placeholders, or look like a secret key, `client`
 * stays null and `configError` says what to fix, so pages can show it.
 */

const REMEMBER_KEY = 'tradelab-remember';

function safeStorage(name: 'localStorage' | 'sessionStorage'): Storage | null {
  if (!browser) return null;
  try {
    const storage = window[name];
    storage.setItem('__tradelab__', '1');
    storage.removeItem('__tradelab__');
    return storage;
  } catch {
    return null; // blocked (private mode, strict settings)
  }
}

const local = safeStorage('localStorage');
const session = safeStorage('sessionStorage');

function remember(): boolean {
  return !local || local.getItem(REMEMBER_KEY) !== 'false';
}

/** "Keep me logged in" on the login page. Unchecked, the session ends when the browser closes. */
export function setRememberMe(keep: boolean): void {
  local?.setItem(REMEMBER_KEY, keep ? 'true' : 'false');
}

// Storage adapter for supabase-js: reads from either store, writes to the one
// that matches the "Keep me logged in" choice.
const authStorage = {
  getItem: (key: string) => session?.getItem(key) || local?.getItem(key) || null,
  setItem: (key: string, value: string) => {
    const keep = remember();
    const target = keep ? local : session;
    const other = keep ? session : local;
    other?.removeItem(key);
    target?.setItem(key, value);
  },
  removeItem: (key: string) => {
    local?.removeItem(key);
    session?.removeItem(key);
  }
};

export const configError: string | null = configProblem(url, anonKey);

export const supabase: SupabaseClient | null =
  browser && !configError
    ? createClient(url!, anonKey!, {
        auth: {
          storage: authStorage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true // picks up the session from confirmation and reset links
        }
      })
    : null;

if (browser && configError) console.error('[TradeLab] ' + configError);
