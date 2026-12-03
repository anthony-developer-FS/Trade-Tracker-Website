import { describe, expect, test } from 'vitest';
import { FREE_MAX_TRADES, isAtLimit, limitMessage, usageText } from './limits';

describe('limits', () => {
  test('usageText says how much of a limit is used', () => {
    expect(usageText(2, 2, 'accounts')).toBe('2 of 2 accounts used');
  });

  test('isAtLimit is true at the limit and false just below it', () => {
    expect(isAtLimit(FREE_MAX_TRADES, FREE_MAX_TRADES)).toBe(true);
    expect(isAtLimit(FREE_MAX_TRADES - 1, FREE_MAX_TRADES)).toBe(false);
  });

  test('limitMessage maps the trade limit hint to the plan message', () => {
    expect(limitMessage('trade_limit_reached', 'x')).toBe('Your plan allows up to 150 trades. Upgrade to add more.');
  });

  test('limitMessage maps the screenshot limit hint', () => {
    expect(limitMessage('screenshot_limit_reached', 'x')).toBe(
      'Your plan allows 5 screenshots in total. Delete one or upgrade to add more.'
    );
  });

  test('limitMessage returns the fallback for an unknown or missing hint', () => {
    expect(limitMessage('something_else', 'fallback text')).toBe('fallback text');
    expect(limitMessage(null, 'fallback text')).toBe('fallback text');
  });
});
