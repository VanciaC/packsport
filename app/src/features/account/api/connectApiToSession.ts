import { setAccessTokenProvider } from '@/shared/api/client';

import { validAccessToken } from '../model/session';

/**
 * Makes every `api` call carry the logged-in player's access token, refreshed when it is
 * about to expire. Called once by the root layout at startup.
 */
export function connectApiToSession() {
  setAccessTokenProvider(() => validAccessToken());
}
