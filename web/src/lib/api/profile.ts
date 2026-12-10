/** The app's profile calls, bound to the API client. Logic and docs: profile-core.ts. */
import { api } from './connection.ts';
import { createProfileApi } from './profile-core.ts';

export type { Profile, ProfilePatch } from './profile-core.ts';

const profile = createProfileApi(api);

export const getProfile = profile.getProfile;
export const updateProfile = profile.updateProfile;
