import { API_URL } from '@/shared/config';

import { clearRefreshToken, loadRefreshToken, saveRefreshToken } from './tokenStorage';

/**
 * The login session, outside React so the API client can use it too.
 *
 * The API gives a short access token (15 minutes, sent on every call) and a single-use
 * refresh token (30 days) to get a new pair (#15). Before each call, `validAccessToken`
 * refreshes the pair when the access token is about to expire. Refreshing twice with the
 * same refresh token would make the API close the whole session (reuse detection), so
 * concurrent calls share one refresh.
 */
export type Tokens = {
  accessToken: string;
  refreshToken: string;
  /** Epoch milliseconds. */
  expiresAt: number;
  playerId: string;
};

/** What the login and refresh endpoints answer (TokenResponse). */
export type TokenPayload = {
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  player?: { id?: string };
};

/** Refresh this long before the access token expires, so a slow call never carries a dead one. */
const EXPIRY_MARGIN_MS = 30_000;

let current: Tokens | null = null;
let refreshing: Promise<Tokens | null> | null = null;
const listeners = new Set<(tokens: Tokens | null) => void>();

/** Called on every login, refresh and logout. Returns a function that unsubscribes. */
export function onSessionChange(listener: (tokens: Tokens | null) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function currentSession(): Tokens | null {
  return current;
}

/** Stores the pair from a login or a refresh. */
export async function startSession(payload: TokenPayload, now = Date.now()): Promise<Tokens> {
  const tokens = toTokens(payload, now);
  await saveRefreshToken(tokens.refreshToken);
  setCurrent(tokens);
  return tokens;
}

/** Forgets the session on this device; the caller tells the API (logout) if it can. */
export async function endSession(): Promise<void> {
  await clearRefreshToken();
  setCurrent(null);
}

/** An access token valid for the next call, refreshing it if needed; null when logged out. */
export async function validAccessToken(now = Date.now()): Promise<string | null> {
  if (current && now < current.expiresAt - EXPIRY_MARGIN_MS) {
    return current.accessToken;
  }
  const refreshed = await refresh(now);
  return refreshed?.accessToken ?? null;
}

/**
 * Gets a new pair with the refresh token in memory, or the stored one at app start.
 * Ends the session if the API refuses it (expired, reused, logged out elsewhere).
 */
export function refresh(now = Date.now()): Promise<Tokens | null> {
  refreshing ??= doRefresh(now).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/**
 * An access token to replace one the API refused (401) although it looked valid: the API was
 * restarted with another signing key, or the clock is off. Another call may have renewed it
 * already; otherwise the pair is refreshed now. Null when the session is over.
 */
export async function renewAccessToken(rejected: string, now = Date.now()): Promise<string | null> {
  if (current && current.accessToken !== rejected && now < current.expiresAt - EXPIRY_MARGIN_MS) {
    return current.accessToken;
  }
  const refreshed = await refresh(now);
  return refreshed?.accessToken ?? null;
}

async function doRefresh(now: number): Promise<Tokens | null> {
  // The stored token first: another tab of the web app may have used the one in memory (it is
  // single-use) and stored the next one. Sending the used one would close the whole session.
  const refreshToken = (await loadRefreshToken()) ?? current?.refreshToken;
  if (!refreshToken) {
    setCurrent(null);
    return null;
  }
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    // Offline or API down: keep the stored token and try again on the next call.
    return null;
  }
  if (!response.ok) {
    await endSession();
    return null;
  }
  return startSession((await response.json()) as TokenPayload, now);
}

function toTokens(payload: TokenPayload, now: number): Tokens {
  const { accessToken, refreshToken, expiresIn, player } = payload;
  if (!accessToken || !refreshToken || !expiresIn || !player?.id) {
    throw new Error('Incomplete token response');
  }
  return { accessToken, refreshToken, expiresAt: now + expiresIn * 1000, playerId: player.id };
}

function setCurrent(tokens: Tokens | null) {
  current = tokens;
  listeners.forEach((listener) => listener(tokens));
}

/** Tests only: back to a fresh app start. */
export function resetSessionForTests() {
  current = null;
  refreshing = null;
  listeners.clear();
}
