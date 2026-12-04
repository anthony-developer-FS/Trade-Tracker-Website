import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Public settings, copied into the browser bundle at build time (see .env.example).
 *
 * Both are optional here on purpose: a missing or placeholder value must not
 * break the build. The Supabase client checks them (lib/supabase/config.ts) and
 * the login and sign-up pages show what to fix.
 */
export const variables = defineEnvVars({
  PUBLIC_SUPABASE_URL: {
    public: true,
    static: true,
    description: 'Supabase "Project URL"',
    schema: (value) => value || undefined
  },
  PUBLIC_SUPABASE_ANON_KEY: {
    public: true,
    static: true,
    description: 'Supabase anon / publishable key. Never the service_role / secret key.',
    schema: (value) => value || undefined
  },
  PUBLIC_API_URL: {
    public: true,
    static: true,
    description: 'TradeLab API base URL, e.g. https://api.trade-lab.net. Empty: saving reports "not connected".',
    schema: (value) => value || undefined
  },
  PUBLIC_SITE_ENV: {
    public: true,
    static: true,
    description: 'Set to "staging" on the test site only. Adds noindex and a Disallow-all robots.txt.',
    schema: (value) => value || undefined
  }
});
