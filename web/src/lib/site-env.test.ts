import { describe, expect, it } from 'vitest';
import { isStaging, robotsTxt } from './site-env';

describe('site environment', () => {
  it('treats only "staging" as staging', () => {
    expect(isStaging('staging')).toBe(true);
    expect(isStaging(' Staging ')).toBe(true);
    expect(isStaging(undefined)).toBe(false);
    expect(isStaging('')).toBe(false);
    expect(isStaging('production')).toBe(false);
  });

  it('blocks every crawler on staging', () => {
    expect(robotsTxt('staging')).toBe('User-agent: *\nDisallow: /\n');
  });

  it('allows crawling in production and when unset', () => {
    expect(robotsTxt('production')).toBe('User-agent: *\nAllow: /\n');
    expect(robotsTxt(undefined)).toBe('User-agent: *\nAllow: /\n');
  });
});
