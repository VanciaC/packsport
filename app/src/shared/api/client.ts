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
/** Gives a new access token for one the API refused, or null when the session is over. */
type AccessTokenRenewer = (rejected: string) => Promise<string | null>;

let accessTokenProvider: AccessTokenProvider = async () => null;
let accessTokenRenewer: AccessTokenRenewer = async () => null;

/**
 * Plugs the login session into the client. shared/ cannot import a feature, so the account
 * feature registers itself at startup (dependency inversion: shared defines the slot,
 * account fills it). See `connectApiToSession` in features/account.
 */
export function setAccessTokenProvider(
  provider: AccessTokenProvider,
  renewer: AccessTokenRenewer = async () => null,
) {
  accessTokenProvider = provider;
  accessTokenRenewer = renewer;
}

/** Reads are safe to send again; a write is not retried behind the player's back. */
const RETRIED_METHODS = new Set(['GET', 'HEAD']);

/**
 * Adds the access token to every call of `api`. A read the API refuses (401) with a token that
 * looked valid (the API restarted with another key...) is sent again once with a renewed token,
 * rather than showing an error until the page is reloaded.
 */
export const auth: Middleware = {
  async onRequest({ request }) {
    const token = await accessTokenProvider();
    if (token) {
      request.headers.set('Authorization', `Bearer ${token}`);
    }
    return request;
  },
  async onResponse({ request, response }) {
    if (response.status !== 401 || !RETRIED_METHODS.has(request.method)) return response;
    const sent = request.headers.get('Authorization')?.replace(/^Bearer /, '');
    if (!sent) return response;
    const renewed = await accessTokenRenewer(sent);
    if (!renewed || renewed === sent) return response;
    const retry = new Request(request);
    retry.headers.set('Authorization', `Bearer ${renewed}`);
    return fetch(retry);
  },
};

/** For the routes that need the logged-in player: almost all of them. */
export const api = createClient<paths>({ baseUrl: API_URL });
api.use(auth);

/** For the public routes: login, sign-up, email links. Never sends a token. */
export const publicApi = createClient<paths>({ baseUrl: API_URL });

/** Request and response types of the API, e.g. `Schemas['PlayerCardResponse']`. */
export type Schemas = import('./schema').components['schemas'];
