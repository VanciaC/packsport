/**
 * Web version of tokenStorage.ts. Browsers have no secure store, so the refresh token goes
 * to localStorage: readable by any script on the page, which is why the access token stays
 * in memory and the refresh token is single-use and rotated by the API (#15). Moving it to
 * an httpOnly cookie would need API changes; worth it before a public web release.
 */
const KEY = 'packsport.refreshToken';

export async function loadRefreshToken(): Promise<string | null> {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    // Private browsing or blocked storage: behave as logged out.
    return null;
  }
}

export async function saveRefreshToken(token: string): Promise<void> {
  try {
    window.localStorage.setItem(KEY, token);
  } catch {
    // The session still works until the tab closes.
  }
}

export async function clearRefreshToken(): Promise<void> {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
