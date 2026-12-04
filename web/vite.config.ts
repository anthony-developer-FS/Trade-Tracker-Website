import adapterNode from '@sveltejs/adapter-node';
import adapterStatic from '@sveltejs/adapter-static';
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
// ADAPTER=node builds a Node server (build/index.js) for Hostinger Node hosting.
// Anything else keeps the static build that GitHub Pages serves today.
const useNode = (globalThis as any).process?.env?.ADAPTER === 'node';

const adapter = useNode
  ? adapterNode({ out: 'build', precompress: true })
  : adapterStatic({
      pages: 'build',
      assets: 'build',
      // Any URL that is not a pre-built page falls back to the app shell, so
      // client-side routes keep working. GitHub Pages serves 404.html for these.
      fallback: '404.html',
      precompress: false,
      strict: true
    });

export default defineConfig({
  plugins: [
    sveltekit({
      adapter,
      paths: {
        base: (globalThis as any).process?.env?.BASE_PATH ?? '',
        relative: false
      }
    })
  ]
});
