import { describe, expect, test } from 'vitest';
import { BROKERS, movedMessage, validateListInput, type List } from './lists';

const existing: List[] = [
  { id: 'a1', name: 'swing', broker_id: 'schwab', account_last4: null, is_paper: false, starting_balance: null, planned_risk_pct: null }
];

describe('validateListInput', () => {
  test('trims the name and accepts a valid list', () => {
    const r = validateListInput({ name: '  Day trades ', broker_id: 'webull' }, existing);
    expect(r).toEqual({ ok: true, value: { name: 'Day trades', broker_id: 'webull', account_last4: null, is_paper: false, starting_balance: null, planned_risk_pct: null } });
  });

  test('rejects a name that matches an existing one ignoring case and spaces', () => {
    const r = validateListInput({ name: ' Swing ', broker_id: 'schwab' }, existing);
    expect(r).toMatchObject({ ok: false, errors: { name: 'You already have a list with that name.' } });
  });

  test('rejects an empty name and a name over 60 characters', () => {
    expect(validateListInput({ name: '   ', broker_id: 'schwab' }, [])).toMatchObject({ ok: false, errors: { name: 'Give the list a name.' } });
    expect(validateListInput({ name: 'x'.repeat(61), broker_id: 'schwab' }, [])).toMatchObject({
      ok: false,
      errors: { name: 'Use 60 characters or fewer.' }
    });
  });

  test('requires a known broker', () => {
    expect(validateListInput({ name: 'A', broker_id: '' }, [])).toMatchObject({ ok: false, errors: { broker_id: 'Pick a broker.' } });
    expect(validateListInput({ name: 'A', broker_id: 'nope' }, [])).toMatchObject({ ok: false, errors: { broker_id: 'Pick a broker.' } });
  });

  test('last 4 must be 1 to 4 letters or digits when given', () => {
    expect(validateListInput({ name: 'A', broker_id: 'other', account_last4: '12345' }, [])).toMatchObject({
      ok: false,
      errors: { account_last4: 'Use up to 4 letters or digits.' }
    });
    expect(validateListInput({ name: 'A', broker_id: 'other', account_last4: ' 12ab ' }, [])).toMatchObject({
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
  test('taking trades out of a list says they stay in All trades', () => {
    expect(movedMessage(2, null)).toBe('2 trades taken out of their list. They stay in All trades.');
  });
});

describe('planned risk fields', () => {
  const base = { name: 'A', broker_id: 'schwab' };
  test('blank means not set', () => {
    expect(validateListInput({ ...base, starting_balance: '  ', planned_risk_pct: '' }, [])).toMatchObject({
      ok: true,
      value: { starting_balance: null, planned_risk_pct: null }
    });
  });
  test('text is parsed, commas allowed', () => {
    expect(validateListInput({ ...base, starting_balance: '25,000', planned_risk_pct: '1.5' }, [])).toMatchObject({
      ok: true,
      value: { starting_balance: 25000, planned_risk_pct: 1.5 }
    });
  });
  test('rejects zero, negative and non-numbers', () => {
    for (const bad of ['0', '-5', 'abc']) {
      expect(validateListInput({ ...base, starting_balance: bad }, [])).toMatchObject({ ok: false, errors: { starting_balance: 'Enter a balance above 0.' } });
    }
  });
  test('percentage must be above 0 and at most 100', () => {
    expect(validateListInput({ ...base, planned_risk_pct: 100 }, [])).toMatchObject({ ok: true });
    for (const bad of [0, 101, '-1']) {
      expect(validateListInput({ ...base, planned_risk_pct: bad }, [])).toMatchObject({
        ok: false,
        errors: { planned_risk_pct: 'Enter a percentage above 0 and up to 100.' }
      });
    }
  });
});
