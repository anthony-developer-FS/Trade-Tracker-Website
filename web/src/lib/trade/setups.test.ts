import { describe, expect, test } from 'vitest';
import { SUGGESTED_SETUPS, buildSetupOptions, cleanSetupName, resolveSetupChoice, SUGGESTED_PREFIX } from './setups';

const saved = [{ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Breakout' }];

describe('buildSetupOptions', () => {
  test('lists saved setups first, then suggestions not yet saved (ignoring case)', () => {
    const options = buildSetupOptions(saved);
    expect(options[0]).toEqual({ value: saved[0].id, label: 'Breakout', kind: 'saved' });
    expect(options.slice(1).map((o) => o.label)).toEqual(['VWAP fade', 'Opening range']);
    expect(options.slice(1).every((o) => o.kind === 'suggested' && o.value.startsWith(SUGGESTED_PREFIX))).toBe(true);
  });

  test('shows every suggestion when nothing is saved', () => {
    expect(buildSetupOptions([]).map((o) => o.label)).toEqual(SUGGESTED_SETUPS);
  });

  test('hides a suggestion once a saved setup has that name in another case', () => {
    expect(buildSetupOptions([{ id: 'x', name: 'vwap FADE' }]).map((o) => o.label)).not.toContain('VWAP fade');
  });
});

describe('resolveSetupChoice', () => {
  test('no choice sends nothing', () => {
    expect(resolveSetupChoice('', '')).toEqual({ setup_id: null, setup_name: null });
  });
  test('a saved setup sends its id', () => {
    expect(resolveSetupChoice(saved[0].id, '')).toEqual({ setup_id: saved[0].id, setup_name: null });
  });
  test('a suggestion sends its name, never a fake id', () => {
    expect(resolveSetupChoice(`${SUGGESTED_PREFIX}Opening range`, '')).toEqual({ setup_id: null, setup_name: 'Opening range' });
  });
  test('a typed new setup sends its cleaned name', () => {
    expect(resolveSetupChoice('__new', '  Gap   and go ')).toEqual({ setup_id: null, setup_name: 'Gap and go' });
  });
  test('a new setup with no name sends nothing', () => {
    expect(resolveSetupChoice('__new', '   ')).toEqual({ setup_id: null, setup_name: null });
  });
});

describe('cleanSetupName', () => {
  test('trims and collapses spaces, caps at 60', () => {
    expect(cleanSetupName('  a   b ')).toBe('a b');
    expect(cleanSetupName('x'.repeat(80))).toHaveLength(60);
  });
});
