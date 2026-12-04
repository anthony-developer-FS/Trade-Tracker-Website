/**
 * Import flow rules, pure and tested: which questions the user still has to
 * answer, whether Commit is allowed, how a saved mapping becomes column
 * indexes, and how an ambiguous date reads each way. The page script only
 * renders what this decides.
 */
import type { Decisions, ImportIssue, ImportPreview } from '#lib/api/imports-core.ts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function isAnswered(issue: ImportIssue, decisions: Decisions): boolean {
  const choice = decisions[issue.id];
  return !!choice && (issue.choices ?? []).some((c) => c.id === choice);
}

/** Confirm issues the user has not answered yet, in the server's order. */
export function unansweredConfirms(issues: ImportIssue[], decisions: Decisions): ImportIssue[] {
  return issues.filter((i) => i.severity === 'confirm' && !isAnswered(i, decisions));
}

/** Warnings the user has not dismissed yet. */
export function openWarnings(issues: ImportIssue[], dismissed: Set<string>): ImportIssue[] {
  return issues.filter((i) => i.severity === 'warning' && !dismissed.has(i.id));
}

/** "Apply to all similar": answer every unanswered issue of the same kind that offers this choice. Never overwrites an answer. */
export function applyChoiceToSimilar(issues: ImportIssue[], source: ImportIssue, choice: string, decisions: Decisions): Decisions {
  const next: Decisions = { ...decisions, [source.id]: choice };
  for (const issue of issues) {
    if (issue.kind !== source.kind || issue.id === source.id || next[issue.id] !== undefined) continue;
    if ((issue.choices ?? []).some((c) => c.id === choice)) next[issue.id] = choice;
  }
  return next;
}

/** Commit needs every question answered, every warning seen, and room under the plan's trade limit. */
export function canCommit(preview: ImportPreview, decisions: Decisions, dismissed: Set<string>): boolean {
  if (!preview.trade_limit.ok) return false;
  if (preview.issues.some((i) => i.severity === 'blocking')) return false;
  return unansweredConfirms(preview.issues, decisions).length === 0 && openWarnings(preview.issues, dismissed).length === 0;
}

/** Server suggestion { field: headerName } -> { field: columnIndex }. Unknown headers are dropped and a column is used once. */
export function mappingFromSuggestion(suggestion: Record<string, string> | null, headers: string[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  if (!suggestion) return mapping;
  const used = new Set<number>();
  for (const [field, header] of Object.entries(suggestion)) {
    const col = headers.indexOf(header);
    if (col === -1 || used.has(col)) continue;
    mapping[field] = col;
    used.add(col);
  }
  return mapping;
}

function show(year: number, month: number, day: number): string {
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** Up to three dates from the sheet that read differently as month/day or day/month, with both readings. */
export function dateSamples(values: string[]): { raw: string; mdy: string; dmy: string }[] {
  const out: { raw: string; mdy: string; dmy: string }[] = [];
  const seen = new Set<string>();
  for (const raw of values) {
    const m = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?![\d])/.exec(raw);
    if (!m) continue;
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a > 12 || b > 12 || a === b || a < 1 || b < 1) continue;
    const day = `${a}/${b}/${m[3]}`;
    if (seen.has(day)) continue;
    seen.add(day);
    let year = Number(m[3]);
    if (m[3].length === 2) year += 2000;
    out.push({ raw: raw.trim(), mdy: show(year, a, b), dmy: show(year, b, a) });
    if (out.length === 3) break;
  }
  return out;
}
