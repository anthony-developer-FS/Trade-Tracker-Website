/**
 * Which deployment this build is for. Set PUBLIC_SITE_ENV=staging on the test
 * site only. Production leaves it unset, so the live site stays indexable.
 */
export function isStaging(siteEnv: string | undefined): boolean {
  return siteEnv?.trim().toLowerCase() === 'staging';
}

/** The robots.txt body: block every crawler on staging, allow all otherwise. */
export function robotsTxt(siteEnv: string | undefined): string {
  return isStaging(siteEnv) ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n';
}
