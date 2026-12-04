# TradeLab web (SvelteKit)

The new TradeLab site, built with SvelteKit and TypeScript. It is being built next to the original
plain HTML site in the repository root, which keeps working until the new one reaches parity.

## Run it

```
cd web
cp .env.example .env     # add your Supabase project URL and anon (publishable) key
npm install
npm run dev              # http://localhost:5173
npm run check            # type check
npm run build            # static site in web/build
```

Never put the `service_role` / secret key in `.env`. Every `PUBLIC_` value ends up in the browser, and the
app refuses to start if it detects a secret key (`src/lib/supabase/config.ts`).

## Built to move

- **Two build modes.** `ADAPTER=node npm run build` makes a Node server (`build/index.js`, `adapter-node`) for
  Hostinger Node hosting; test.trade-lab.net uses it. Without `ADAPTER`, `npm run build` makes plain files (`adapter-static`). The static files run on GitHub Pages,
  Netlify, Cloudflare Pages, S3 or any web server, so moving to our own hosting changes nothing in the code.
- **Settings come from environment variables** (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`), set on
  the machine that builds the site. No keys are stored in the repository.
- **Sub-folder hosting is optional.** On GitHub Pages project sites build with
  `BASE_PATH=/Trade-Tracker-Website npm run build`. On its own domain, leave `BASE_PATH` unset.
- **Phone and desktop apps later.** The same site can be wrapped with Capacitor (iOS, Android) and Tauri
  (desktop). `static/manifest.webmanifest` already makes it installable; the offline service worker comes
  in a later stage.
- **Private logic stays on our servers.** The browser only shows data and collects input. Anything
  proprietary runs behind the submit stubs in `assets/js/lib/server.js`, which move into `src/lib/api/`
  when the trade pages are ported (the contact form's stub is already there).

## Layout

```
src/env.ts                  Public settings (Supabase URL and anon key)
src/lib/supabase/           Client, "Keep me logged in" storage, secret-key safety check
src/lib/auth/               Signed-in state, ?next= safety, friendly error messages
src/lib/theme.svelte.ts     Night mode (the first value is set in app.html before paint)
src/lib/components/         Header, footer, brand, theme toggle, auth page shell, password field
src/lib/styles/             Pop Market theme, base, components and per-page CSS (from assets/css)
src/lib/assets/fonts/       Self-hosted fonts (no Google Fonts)
src/routes/(site)/          Public pages: home, privacy, terms, contact
src/routes/(auth)/          Log in, sign up, forgot password, reset password
src/routes/(app)/           Pages that need a signed-in user (guarded in the layout): trade log, add trade, import
src/lib/legacy/            Add trade and import behaviour carried over from the original scripts
src/lib/api/               The only place data leaves the browser for our servers (*-core.ts are pure and tested)
static/vendor/sheetjs/     Self-hosted spreadsheet reader, loaded only on the import page
```

Imports use `#lib/...` (SvelteKit 3 replaced `$lib`), written with the file extension.

## Migration stages

1. **Foundation (done).** Scaffold, shared layout, theme, Supabase client and auth, log in / sign up /
   forgot / reset password, legal pages.
2. **Public pages (done).** Full landing page; contact form validates and sends through a stub (`src/lib/api/contact.ts`) until an endpoint is chosen.
3. **Trade pages (done).** Trade log (still sample rows), add trade and import (SheetJS reader), behind the `(app)` guard. Their behaviour is the original scripts moved into `src/lib/legacy/`; turning them into reactive Svelte is a later cleanup.
4. **Server hand-off (in progress).** Add Trade save, accounts and usage, and the import flow (preview, questions, commit, overlap review) call TradeLab-Backend through `src/lib/api/` (`http.ts` client, `connection.ts` binds `PUBLIC_API_URL` and the Supabase token). With `PUBLIC_API_URL` empty they report "not connected". Still to come: loading trades (Trade log, edit) once the backend has `GET /trades`, and the contact endpoint.
5. **Installable app.** Service worker, offline shell, real icons; then Capacitor and Tauri shells.
6. **Cut over.** Deploy `web/build` to the real host, retire the root HTML site and `assets/js`.
