import { describe, expect, test } from 'vitest';
import { canDelete } from './account';

describe('delete account gate', () => {
  test('needs the exact word and a password', () => {
    expect(canDelete('DELETE', 'pw')).toBe(true);
    expect(canDelete(' DELETE ', 'pw')).toBe(true);
    expect(canDelete('delete', 'pw')).toBe(false);
    expect(canDelete('DELETE', '')).toBe(false);
    expect(canDelete('', '')).toBe(false);
  });
});
