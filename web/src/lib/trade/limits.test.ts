import { describe, expect, test } from 'vitest';
import { FREE_MAX_TRADES, NO_ACCOUNT_LABEL, isAtLimit, limitMessage, meterFull, meterText, usageText } from './limits';

describe('limits', () => {
  test('usageText says how much of a limit is used', () => {
    expect(usageText(2, 2, 'accounts')).toBe('2 of 2 accounts used');
  });

  test('meterText reads a server meter, and a null limit is unlimited', () => {
    expect(meterText({ used: 3, limit: 150 }, 'trades')).toBe('3 of 150 trades used');
    expect(meterText({ used: 3, limit: null }, 'trades')).toBe('3 trades · Unlimited');
  });

  test('meterFull is true at the limit and never for an unlimited meter', () => {
    expect(meterFull({ used: 2, limit: 2 })).toBe(true);
    expect(meterFull({ used: 1, limit: 2 })).toBe(false);
    expect(meterFull({ used: 999, limit: null })).toBe(false);
  });

  test('trades without an account are labelled No account', () => {
    expect(NO_ACCOUNT_LABEL).toBe('No account');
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
