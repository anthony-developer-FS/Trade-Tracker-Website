/** The app's API client: PUBLIC_API_URL plus the signed-in user's Supabase token. */
import { PUBLIC_API_URL } from '$app/env/public';
import { supabase } from '#lib/supabase/client.ts';
import { createApi } from './http.ts';

export const api = createApi({
  baseUrl: PUBLIC_API_URL,
  getToken: async () => {
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }
});
