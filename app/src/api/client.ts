import createClient, { type Middleware } from 'openapi-fetch';

import { validAccessToken } from '@/auth/session';
import { API_URL } from '@/config';

import type { paths } from './schema';

/**
 * Typed API clients, generated from the API's OpenAPI description (`npm run api:generate`).
 * `api.GET('/api/players/{playerId}/card', ...)` checks the path, the parameters and the
 * response type at compile time: renaming a field in Java breaks the app's build, not the
 * app in a player's hands.
 */

/** Adds the access token to every call, refreshing it first when it is about to expire. */
const auth: Middleware = {
  async onRequest({ request }) {
    const token = await validAccessToken();
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`);
    }
    return request;
  },
};

/** For the routes that need the logged-in player: almost all of them. */
export const api = createClient<paths>({ baseUrl: API_URL });
api.use(auth);

/** For the public routes: login, sign-up, email links. Never sends a token. */
export const publicApi = createClient<paths>({ baseUrl: API_URL });

/**
 * The message of an API error. The API answers errors as RFC 9457 problem details
 * (`{"detail": "..."}`), not described in the OpenAPI yet, hence the loose type.
 */
export function problemDetail(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'detail' in error && typeof error.detail === 'string') {
    return error.detail;
  }
  return undefined;
}
