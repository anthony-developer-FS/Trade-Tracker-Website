/**
 * Supabase settings and the safety check that runs before a client is built.
 *
 * Kept free of imports so it can be tested without a browser or SvelteKit.
 */

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/** The service_role JWT and the sb_secret_ keys must never reach a browser. */
export function isSecretKey(key: string): boolean {
  if (/^sb_secret_/.test(key)) return true;
  try {
    const part = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part)).role === 'service_role';
  } catch {
    return false;
  }
}

/** Returns what is wrong with the settings, in plain words, or null if all is well. */
export function configProblem(url: string | undefined, anonKey: string | undefined): string | null {
  if (!url || !anonKey) {
    return 'Supabase is not configured. Copy web/.env.example to web/.env and add your project URL and anon key.';
  }
  if (url.includes('YOUR-PROJECT-REF') || anonKey.startsWith('YOUR-')) {
    return 'web/.env still has the placeholder values. Add your Supabase project URL and anon key.';
  }
  if (isSecretKey(anonKey)) {
    return 'PUBLIC_SUPABASE_ANON_KEY contains a secret/service_role key. Remove it now and use the anon (publishable) key instead. Rotate the leaked key in Supabase.';
  }
  return null;
}
