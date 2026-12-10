/** GET and PATCH /profile. Pure: takes the API client. The app's bound copy is profile.ts. */
import type { Profile } from '#lib/trade/profile.ts';
import type { Api } from './http.ts';

export type { Profile };
export type ProfilePatch = Partial<Pick<Profile, 'display_name' | 'timezone' | 'base_currency'>>;

export function createProfileApi(api: Api) {
  if (!api.connected) {
    let profile: Profile = {
      display_name: null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
      base_currency: 'USD',
      plan_id: 'free'
    };
    return {
      async getProfile(): Promise<Profile> {
        return profile;
      },
      async updateProfile(patch: ProfilePatch): Promise<Profile> {
        profile = { ...profile, ...patch };
        return profile;
      }
    };
  }
  return {
    getProfile: () => api.request<Profile>('GET', '/profile'),
    updateProfile: (patch: ProfilePatch) => api.request<Profile>('PATCH', '/profile', { json: patch })
  };
}
