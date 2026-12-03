/**
 * Free-plan limits and the label for trades without an account.
 * Business numbers, not final: change them here and nowhere else.
 * The server enforces the same limits; these only drive the meters and messages.
 */
export const FREE_MAX_ACCOUNTS = 2;
export const FREE_MAX_TRADES = 150;
export const FREE_MAX_SCREENSHOTS = 5;
export const FREE_MAX_SCREENSHOTS_PER_TRADE = 1;
export const NO_ACCOUNT_LABEL = 'Main';

export function usageText(used: number, max: number, noun: string): string {
  return `${used} of ${max} ${noun} used`;
}

export function isAtLimit(used: number, max: number): boolean {
  return used >= max;
}

// Messages for the hints the database sends with a P0001 limit error.
// The server's own message is shown when there is one; this is the fallback by hint.
const MESSAGES: Record<string, string> = {
  trade_limit_reached: `Your plan allows up to ${FREE_MAX_TRADES} trades. Upgrade to add more.`,
  screenshot_limit_reached: `Your plan allows ${FREE_MAX_SCREENSHOTS} screenshots in total. Delete one or upgrade to add more.`,
  instrument_limit_reached: 'You have reached today’s limit for new symbols. Try again tomorrow.'
};

export function limitMessage(hint: string | null | undefined, fallback: string): string {
  return (hint && MESSAGES[hint]) || fallback;
}
