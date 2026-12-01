import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

/**
 * Host-agnostic on purpose. Today the build is plain static files, so it can be
 * uploaded to GitHub Pages, Netlify, Cloudflare Pages, S3 or any web server.
 *
 * BASE_PATH is only needed when the site is served from a sub-folder, for example
 * a GitHub Pages project site: BASE_PATH=/Trade-Tracker-Website npm run build
 * On its own domain, leave it empty.
 */
export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter({
        pages: 'build',
        assets: 'build',
        // Any URL that is not a pre-built page falls back to the app shell, so
        // client-side routes keep working. GitHub Pages serves 404.html for these.
        fallback: '404.html',
        precompress: false,
        strict: true
      }),
      paths: {
        base: (globalThis as any).process?.env?.BASE_PATH ?? '',
        relative: false
      }
    })
  ]
});
