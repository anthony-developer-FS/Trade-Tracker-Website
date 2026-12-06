/** Rules for the Setup field: saved setups, suggestions, and what a choice sends to the API. */

export type Setup = { id: string; name: string };
export type SetupOption = { value: string; label: string; kind: 'saved' | 'suggested' };

/** Offered until the user has a setup with that name. Choosing one saves it as a real setup. */
export const SUGGESTED_SETUPS = ['Breakout', 'VWAP fade', 'Opening range'];

export const SUGGESTED_PREFIX = 'suggested:';
export const NEW_SETUP_VALUE = '__new';
export const MAX_SETUP_NAME = 60;

export function cleanSetupName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_SETUP_NAME);
}

export function buildSetupOptions(saved: Setup[]): SetupOption[] {
  const have = new Set(saved.map((s) => s.name.trim().toLowerCase()));
  return [
    ...saved.map((s): SetupOption => ({ value: s.id, label: s.name, kind: 'saved' })),
    ...SUGGESTED_SETUPS.filter((n) => !have.has(n.toLowerCase())).map(
      (n): SetupOption => ({ value: SUGGESTED_PREFIX + n, label: n, kind: 'suggested' })
    )
  ];
}

/** A real id for a saved setup, or a name the server turns into a setup. Never a made-up id. */
export function resolveSetupChoice(value: string, typedName: string): { setup_id: string | null; setup_name: string | null } {
  if (!value) return { setup_id: null, setup_name: null };
  if (value === NEW_SETUP_VALUE) {
    const name = cleanSetupName(typedName);
    return { setup_id: null, setup_name: name || null };
  }
  if (value.startsWith(SUGGESTED_PREFIX)) return { setup_id: null, setup_name: value.slice(SUGGESTED_PREFIX.length) };
  return { setup_id: value, setup_name: null };
}
