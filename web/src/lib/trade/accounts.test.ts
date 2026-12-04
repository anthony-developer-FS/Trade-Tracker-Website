import { describe, expect, test } from 'vitest';
import { BROKERS, movedMessage, validateAccountInput, type Account } from './accounts';

const existing: Account[] = [
  { id: 'a1', name: 'swing', broker_id: 'schwab', account_last4: null, is_paper: false }
];

describe('validateAccountInput', () => {
  test('trims the name and accepts a valid account', () => {
    const r = validateAccountInput({ name: '  Day trades ', broker_id: 'webull' }, existing);
    expect(r).toEqual({ ok: true, value: { name: 'Day trades', broker_id: 'webull', account_last4: null, is_paper: false } });
  });

  test('rejects a name that matches an existing one ignoring case and spaces', () => {
    const r = validateAccountInput({ name: ' Swing ', broker_id: 'schwab' }, existing);
    expect(r).toMatchObject({ ok: false, errors: { name: 'You already have an account with that name.' } });
  });

  test('rejects an empty name and a name over 60 characters', () => {
    expect(validateAccountInput({ name: '   ', broker_id: 'schwab' }, [])).toMatchObject({ ok: false, errors: { name: 'Give the account a name.' } });
    expect(validateAccountInput({ name: 'x'.repeat(61), broker_id: 'schwab' }, [])).toMatchObject({
      ok: false,
      errors: { name: 'Use 60 characters or fewer.' }
    });
  });

  test('requires a known broker', () => {
    expect(validateAccountInput({ name: 'A', broker_id: '' }, [])).toMatchObject({ ok: false, errors: { broker_id: 'Pick a broker.' } });
    expect(validateAccountInput({ name: 'A', broker_id: 'nope' }, [])).toMatchObject({ ok: false, errors: { broker_id: 'Pick a broker.' } });
  });

  test('last 4 must be 1 to 4 letters or digits when given', () => {
    expect(validateAccountInput({ name: 'A', broker_id: 'other', account_last4: '12345' }, [])).toMatchObject({
      ok: false,
      errors: { account_last4: 'Use up to 4 letters or digits.' }
    });
    expect(validateAccountInput({ name: 'A', broker_id: 'other', account_last4: ' 12ab ' }, [])).toMatchObject({
      ok: true,
      value: { account_last4: '12ab' }
    });
  });

  test('the broker list has the 8 database brokers', () => {
    expect(BROKERS.map((b) => b.id)).toEqual([
      'schwab', 'fidelity', 'robinhood', 'interactive_brokers', 'webull', 'tradovate', 'ninjatrader', 'other'
    ]);
  });
});

describe('movedMessage', () => {
  test('says how many trades moved and where', () => {
    expect(movedMessage(1, 'Swing')).toBe('1 trade moved to Swing.');
    expect(movedMessage(3, 'Swing')).toBe('3 trades moved to Swing.');
  });
  test('taking trades out of an account says they stay in All accounts', () => {
    expect(movedMessage(2, null)).toBe('2 trades taken out of their account. They stay in All accounts.');
  });
});
