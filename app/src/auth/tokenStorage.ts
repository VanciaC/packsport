import * as SecureStore from 'expo-secure-store';

/**
 * Keeps the refresh token across app restarts, on iOS and Android: in the Keychain /
 * Keystore through SecureStore. The web version is tokenStorage.web.ts; Metro picks the
 * right file for each platform, like a Laravel config that differs per environment.
 * The access token is never stored: it lives in memory for 15 minutes.
 */
const KEY = 'packsport.refreshToken';

export async function loadRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY);
}

export async function saveRefreshToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, token);
}

export async function clearRefreshToken(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
