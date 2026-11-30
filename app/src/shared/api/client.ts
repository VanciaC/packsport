import createClient, { type Middleware } from 'openapi-fetch';

import { API_URL } from '@/shared/config';

import type { paths } from './schema';

/**
 * Typed API clients, generated from the API's OpenAPI description (`npm run api:generate`).
 * `api.GET('/api/players/{playerId}/card', ...)` checks the path, the parameters and the
 * response type at compile time: renaming a field in Java breaks the app's build, not the
 * app in a player's hands.
 *
 * Screens never use these clients directly: each feature wraps its calls in hooks (its
 * `api/` folder), like a Laravel controller going through a service.
 */

type AccessTokenProvider = () => Promise<string | null>;

let accessTokenProvider: AccessTokenProvider = async () => null;

/**
 * Plugs the login session into the client. shared/ cannot import a feature, so the account
 * feature registers itself at startup (dependency inversion: shared defines the slot,
 * account fills it). See `connectApiToSession` in features/account.
 */
export function setAccessTokenProvider(provider: AccessTokenProvider) {
  accessTokenProvider = provider;
}

/** Adds the access token to every call of `api`. */
const auth: Middleware = {
  async onRequest({ request }) {
    const token = await accessTokenProvider();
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

/** Request and response types of the API, e.g. `Schemas['PlayerCardResponse']`. */
export type Schemas = import('./schema').components['schemas'];
