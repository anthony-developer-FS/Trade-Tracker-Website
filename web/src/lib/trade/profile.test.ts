import { describe, expect, test } from 'vitest';
import { profileChanged, timeZoneOptions, validateProfileInput } from './profile';

const zones = ['America/Phoenix', 'UTC'];

describe('profile form', () => {
  test('zone list always holds the saved zone and UTC', () => {
    const list = timeZoneOptions('Asia/Kolkata', ['America/Phoenix']);
    expect(list).toEqual(['America/Phoenix', 'Asia/Kolkata', 'UTC']);
  });

  test('a blank name is saved as no name', () => {
    expect(validateProfileInput({ display_name: '  ', timezone: 'UTC', base_currency: 'USD' }, zones)).toEqual({
      ok: true,
      value: { display_name: null, timezone: 'UTC', base_currency: 'USD' }
    });
  });

  test('rejects unknown zone, currency and a long name', () => {
    const result = validateProfileInput({ display_name: 'x'.repeat(81), timezone: 'Mars/Base', base_currency: 'XXX' }, zones);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['base_currency', 'display_name', 'timezone']);
  });

  test('knows when nothing changed', () => {
    const saved = { display_name: 'Sam', timezone: 'UTC', base_currency: 'USD', plan_id: 'free' };
    expect(profileChanged(saved, { display_name: ' Sam ', timezone: 'UTC', base_currency: 'USD' })).toBe(false);
    expect(profileChanged(saved, { display_name: 'Sam', timezone: 'America/Phoenix', base_currency: 'USD' })).toBe(true);
  });
});
