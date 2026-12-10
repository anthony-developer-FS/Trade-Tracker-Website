/** Rules shared by the Settings lists of setups and tags: both are quick-pick helpers for the Add trade form. */

export type HelperItem = { id: string; name: string };
export type HelperKind = { path: 'setups' | 'tags'; noun: 'setup' | 'tag'; maxLength: number };

export const SETUP_KIND: HelperKind = { path: 'setups', noun: 'setup', maxLength: 60 };
export const TAG_KIND: HelperKind = { path: 'tags', noun: 'tag', maxLength: 40 };

export function cleanHelperName(name: string): string {
  return name.replace(/\s+/g, ' ').trim();
}

export type NameResult = { ok: true; name: string } | { ok: false; error: string };

export function validateHelperName(name: string, existing: HelperItem[], kind: HelperKind): NameResult {
  const clean = cleanHelperName(name);
  if (!clean) return { ok: false, error: `Give the ${kind.noun} a name.` };
  if (clean.length > kind.maxLength) return { ok: false, error: `Use ${kind.maxLength} characters or fewer.` };
  if (existing.some((i) => i.name.toLowerCase() === clean.toLowerCase())) {
    return { ok: false, error: `You already have a ${kind.noun} with that name.` };
  }
  return { ok: true, name: clean };
}
