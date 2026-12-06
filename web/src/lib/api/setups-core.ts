/** GET /setups. Pure: takes the API client. The app's bound copy is setups.ts. */
import type { Setup } from '#lib/trade/setups.ts';
import type { Api } from './http.ts';

export type { Setup };

export function createSetupsApi(api: Api) {
  return {
    /** The user's saved setups, A to Z. Empty without an API URL. */
    async listSetups(): Promise<Setup[]> {
      if (!api.connected) return [];
      const data = await api.request<{ setups: Setup[] }>('GET', '/setups');
      return data.setups;
    }
  };
}
