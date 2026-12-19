import { setAccessTokenProvider } from '@/shared/api/client';

import { renewAccessToken, validAccessToken } from '../model/session';

/**
 * Makes every `api` call carry the logged-in player's access token, refreshed when it is
 * about to expire, or when the API refuses it. Called once by the root layout at startup.
 */
export function connectApiToSession() {
  setAccessTokenProvider(
    () => validAccessToken(),
    (rejected) => renewAccessToken(rejected),
  );
}
