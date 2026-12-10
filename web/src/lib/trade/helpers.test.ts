import { describe, expect, test } from 'vitest';
import { SETUP_KIND, TAG_KIND, cleanHelperName, validateHelperName } from './helpers';

describe('helper names', () => {
  test('tidies spaces', () => {
    expect(cleanHelperName('  Gap   and go ')).toBe('Gap and go');
  });
  test('needs a name', () => {
    expect(validateHelperName('   ', [], SETUP_KIND)).toEqual({ ok: false, error: 'Give the setup a name.' });
  });
  test('limits differ: 60 for setups, 40 for tags', () => {
    const name = 'x'.repeat(41);
    expect(validateHelperName(name, [], SETUP_KIND).ok).toBe(true);
    expect(validateHelperName(name, [], TAG_KIND)).toEqual({ ok: false, error: 'Use 40 characters or fewer.' });
  });
  test('refuses a name already in the list, ignoring case', () => {
    const result = validateHelperName('fomo', [{ id: '1', name: 'FOMO' }], TAG_KIND);
    expect(result).toEqual({ ok: false, error: 'You already have a tag with that name.' });
  });
});
