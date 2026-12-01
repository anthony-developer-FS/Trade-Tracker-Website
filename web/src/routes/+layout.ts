// Every page is built to plain HTML at build time, then takes over in the browser.
// Anything that needs the signed-in user waits for the browser (see lib/auth/session.svelte.ts).
export const prerender = true;
// Folder-style URLs (/login/index.html) work on every static host with no extra setup.
export const trailingSlash = 'always';
