import type { User } from '@supabase/supabase-js';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';

import { supabase } from '#lib/supabase/client.ts';

/**
 * Who is signed in. Shared by the layouts and pages.
 *
 *   auth.user      the signed-in user, or null
 *   auth.loaded    false until the stored session has been checked once
 */
class AuthState {
  user = $state<User | null>(null);
  loaded = $state(false);
  signingOut = false;
}

export const auth = new AuthState();

let started = false;

/** Call once from the root layout, in the browser. */
export function startAuth(): void {
  if (started) return;
  started = true;

  if (!supabase) {
    auth.loaded = true;
    return;
  }

  supabase.auth.getSession().then(
    ({ data }) => {
      auth.user = data.session?.user ?? null;
      auth.loaded = true;
    },
    () => {
      auth.loaded = true;
    }
  );

  supabase.auth.onAuthStateChange((_event, session) => {
    auth.user = session?.user ?? null;
    auth.loaded = true;
  });
}

export async function signOut(): Promise<void> {
  auth.signingOut = true;
  // Even if the request fails (offline), the local session is cleared.
  try {
    await supabase?.auth.signOut();
  } catch {
    // ignore: we leave either way
  }
  await goto(resolve('/(site)'));
  auth.signingOut = false;
}
