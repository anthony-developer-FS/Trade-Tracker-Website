import { describe, expect, test } from 'vitest';
import {
  applyChoiceToSimilar,
  assumedStamp,
  canCommit,
  dateSamples,
  mappingFromSuggestion,
  openWarnings,
  unansweredConfirms
} from './import-flow';
import type { ImportIssue, ImportPreview } from '#lib/api/imports-core.ts';

const cross = (id: string): ImportIssue => ({
  id,
  kind: 'position_crosses_zero',
  severity: 'confirm',
  message: id,
  choices: [{ id: 'earlier_position', label: 'a' }, { id: 'reverse', label: 'b' }, { id: 'skip', label: 'c' }]
});
const dupes: ImportIssue = { id: 'duplicates', kind: 'duplicates', severity: 'confirm', message: 'd', choices: [{ id: 'skip', label: 's' }] };
const open: ImportIssue = { id: 'open_at_end', kind: 'open_at_end', severity: 'warning', message: 'w' };

function preview(issues: ImportIssue[], ok = true): ImportPreview {
  return {
    status: 'preview',
    summary: { rows_read: 1, rows_valid: 1, rows_with_errors: 0, duplicates: 0, fills: 1, trades: 1, trades_open: 0 },
    trade_limit: { used: 0, limit: 150, would_create: 1, ok },
    row_errors: [],
    issues
  };
}

describe('unansweredConfirms', () => {
  test('lists confirm issues without a decision, in order, ignoring warnings', () => {
    const issues = [cross('a'), cross('b'), open];
    expect(unansweredConfirms(issues, { a: 'skip' }).map((i) => i.id)).toEqual(['b']);
  });
  test('an answer that is not one of the choices does not count', () => {
    expect(unansweredConfirms([cross('a')], { a: 'bogus' }).map((i) => i.id)).toEqual(['a']);
  });
});

describe('applyChoiceToSimilar', () => {
  test('answers every unanswered issue of the same kind that offers the choice', () => {
    const issues = [cross('a'), cross('b'), dupes];
    expect(applyChoiceToSimilar(issues, cross('a'), 'reverse', {})).toEqual({ a: 'reverse', b: 'reverse' });
  });
  test('keeps answers the user already gave', () => {
    expect(applyChoiceToSimilar([cross('a'), cross('b')], cross('a'), 'skip', { b: 'reverse' })).toEqual({ a: 'skip', b: 'reverse' });
  });
});

describe('openWarnings and canCommit', () => {
  test('warnings must be dismissed before commit', () => {
    const p = preview([open]);
    expect(openWarnings(p.issues, new Set()).map((i) => i.id)).toEqual(['open_at_end']);
    expect(canCommit(p, {}, new Set())).toBe(false);
    expect(canCommit(p, {}, new Set(['open_at_end']))).toBe(true);
  });
  test('unanswered confirms block commit', () => {
    expect(canCommit(preview([dupes]), {}, new Set())).toBe(false);
    expect(canCommit(preview([dupes]), { duplicates: 'skip' }, new Set())).toBe(true);
  });
  test('a trade limit that would be exceeded blocks commit', () => {
    expect(canCommit(preview([], false), {}, new Set())).toBe(false);
  });
  test('no issues can commit', () => {
    expect(canCommit(preview([]), {}, new Set())).toBe(true);
  });
});

describe('mappingFromSuggestion', () => {
  const headers = ['Exec Time', 'Symbol', 'Qty'];
  test('turns field -> header name into field -> column index', () => {
    expect(mappingFromSuggestion({ executed_at: 'Exec Time', symbol: 'Symbol' }, headers)).toEqual({ executed_at: 0, symbol: 1 });
  });
  test('ignores headers that are not in the sheet and null suggestions', () => {
    expect(mappingFromSuggestion({ price: 'Nope' }, headers)).toEqual({});
    expect(mappingFromSuggestion(null, headers)).toEqual({});
  });
  test('uses each column once', () => {
    expect(mappingFromSuggestion({ symbol: 'Symbol', side: 'Symbol' }, headers)).toEqual({ symbol: 1 });
  });
});

describe('dateSamples', () => {
  test('shows how a day/month ambiguous date reads each way', () => {
    expect(dateSamples(['03/04/2026'])).toEqual([{ raw: '03/04/2026', mdy: 'Mar 4, 2026', dmy: 'Apr 3, 2026' }]);
  });
  test('skips dates that only read one way and non-dates, and caps at three', () => {
    const samples = dateSamples(['13/04/2026', 'hello', '01/02/2026', '03/04/2026', '05/06/2026', '07/08/2026']);
    expect(samples.map((s) => s.raw)).toEqual(['01/02/2026', '03/04/2026', '05/06/2026']);
  });
  test('shows each date once even when several rows share it', () => {
    expect(dateSamples(['03/02/2026 09:31', '03/02/2026 11:05', '04/02/2026']).map((s) => s.raw)).toEqual(['03/02/2026 09:31', '04/02/2026']);
  });
  test('handles two-digit years and dots and dashes', () => {
    expect(dateSamples(['03-04-26 09:30'])[0]).toMatchObject({ mdy: 'Mar 4, 2026', dmy: 'Apr 3, 2026' });
  });
});

describe('assumedStamp', () => {
  const noon = Date.UTC(2026, 11, 6, 17, 30, 5); // 10:30:05 in Phoenix, 12:30:05 in Chicago
  test('uses today in the sheet time zone with the import time when the sheet has no time', () => {
    expect(assumedStamp('', noon, 'America/Phoenix')).toBe('2026-12-06T10:30:05');
  });
  test('keeps a time from the sheet and puts it on today', () => {
    expect(assumedStamp('9:31', noon, 'America/Phoenix')).toBe('2026-12-06T09:31:00');
    expect(assumedStamp('2:05:09 PM', noon, 'America/Phoenix')).toBe('2026-12-06T14:05:09');
    expect(assumedStamp('12:00 AM', noon, 'America/Phoenix')).toBe('2026-12-06T00:00:00');
  });
  test('uses the date where the sheet time zone is, not the UTC date', () => {
    const lateUtc = Date.UTC(2026, 11, 7, 3, 0, 0); // still Dec 6 in Phoenix
    expect(assumedStamp('', lateUtc, 'America/Phoenix')).toBe('2026-12-06T20:00:00');
  });
  test('rows a second apart stay in order', () => {
    expect(assumedStamp('', noon + 1000, 'America/Phoenix')).toBe('2026-12-06T10:30:06');
  });
  test('falls back to the browser zone for an unknown zone', () => {
    expect(assumedStamp('', noon, 'Not/AZone')).toMatch(/^2026-12-0[67]T\d\d:\d\d:\d\d$/);
  });
});
