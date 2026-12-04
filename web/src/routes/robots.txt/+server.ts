import { PUBLIC_SITE_ENV } from '$app/env/public';
import { robotsTxt } from '#lib/site-env.ts';

export const prerender = true;

export function GET() {
  return new Response(robotsTxt(PUBLIC_SITE_ENV), {
    headers: { 'content-type': 'text/plain; charset=utf-8' }
  });
}
