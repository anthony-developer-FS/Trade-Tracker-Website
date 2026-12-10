/** Rules for the Settings profile form. */

export type Profile = { display_name: string | null; timezone: string; base_currency: string; plan_id: string };
export type ProfileInput = { display_name: string; timezone: string; base_currency: string };

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF'];
export const MAX_DISPLAY_NAME = 80;

/** Every zone the browser knows, with the user's saved one (and the browser's own) always present. */
export function timeZoneOptions(saved: string, supported?: string[]): string[] {
  let zones = supported;
  if (!zones) {
    try {
      zones = Intl.supportedValuesOf('timeZone');
    } catch {
      zones = [];
    }
  }
  const set = new Set(zones);
  set.add('UTC');
  if (saved) set.add(saved);
  return [...set].sort((a, b) => a.localeCompare(b));
}

export type ProfileResult =
  | { ok: true; value: { display_name: string | null; timezone: string; base_currency: string } }
  | { ok: false; errors: Record<string, string> };

export function validateProfileInput(input: ProfileInput, zones: string[]): ProfileResult {
  const errors: Record<string, string> = {};
  const name = input.display_name.replace(/\s+/g, ' ').trim();
  if (name.length > MAX_DISPLAY_NAME) errors.display_name = `Use ${MAX_DISPLAY_NAME} characters or fewer.`;
  if (!zones.includes(input.timezone)) errors.timezone = 'Pick a time zone from the list.';
  if (!CURRENCIES.includes(input.base_currency)) errors.base_currency = 'Pick a currency from the list.';
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { display_name: name || null, timezone: input.timezone, base_currency: input.base_currency } };
}

/** True when the form differs from what is saved. */
export function profileChanged(saved: Profile, input: ProfileInput): boolean {
  return (saved.display_name ?? '') !== input.display_name.replace(/\s+/g, ' ').trim() ||
    saved.timezone !== input.timezone || saved.base_currency !== input.base_currency;
}
