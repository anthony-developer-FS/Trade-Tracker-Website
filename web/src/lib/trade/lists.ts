/** Rules for a list: a named group (for example one strategy or brokerage account) a trade can be filed under, so its performance can be tracked on its own. */

export type List = {
  id: string;
  name: string;
  broker_id: string;
  account_last4: string | null;
  is_paper: boolean;
};

export type ListInput = Omit<List, 'id'>;

// Same ids as public.brokers in TradeLab-Backend supabase/migrations/20261025000100_foundation.sql.
export const BROKERS: { id: string; name: string }[] = [
  { id: 'schwab', name: 'Charles Schwab / thinkorswim' },
  { id: 'fidelity', name: 'Fidelity' },
  { id: 'robinhood', name: 'Robinhood' },
  { id: 'interactive_brokers', name: 'Interactive Brokers' },
  { id: 'webull', name: 'Webull' },
  { id: 'tradovate', name: 'Tradovate' },
  { id: 'ninjatrader', name: 'NinjaTrader' },
  { id: 'other', name: 'Other' }
];

export type ListResult =
  | { ok: true; value: ListInput }
  | { ok: false; errors: Record<string, string> };

export function validateListInput(
  input: { name: string; broker_id: string; account_last4?: string; is_paper?: boolean },
  existing: List[]
): ListResult {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const last4 = (input.account_last4 ?? '').trim();

  if (!name) errors.name = 'Give the list a name.';
  else if (name.length > 60) errors.name = 'Use 60 characters or fewer.';
  else if (existing.some((a) => a.name.trim().toLowerCase() === name.toLowerCase())) {
    errors.name = 'You already have a list with that name.';
  }

  if (!BROKERS.some((b) => b.id === input.broker_id)) errors.broker_id = 'Pick a broker.';
  if (last4 && !/^[A-Za-z0-9]{1,4}$/.test(last4)) errors.account_last4 = 'Use up to 4 letters or digits.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { name, broker_id: input.broker_id, account_last4: last4 || null, is_paper: !!input.is_paper }
  };
}

/** The confirmation shown after "Move to list": `listName` null means taken out of any list. */
export function movedMessage(count: number, listName: string | null): string {
  const noun = `${count} ${count === 1 ? 'trade' : 'trades'}`;
  if (listName === null) return `${noun} taken out of their list. They stay in All trades.`;
  return `${noun} moved to ${listName}.`;
}
