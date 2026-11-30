/**
 * Where the API lives. `EXPO_PUBLIC_*` variables are inlined at build time, like Vite's
 * `VITE_*` ones: set EXPO_PUBLIC_API_URL for another environment. The default is the API
 * started by `make api`. On an Android emulator, use http://10.0.2.2:8080 instead.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

/**
 * The full URL of a path the API gives, such as a photo's `/api/images/{id}`. Null stays null,
 * and a full URL (a CDN, later) is kept as it is.
 */
export function apiUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return /^https?:\/\//.test(path) ? path : `${API_URL}${path}`;
}

/** The only sport of the MVP. Its configuration (categories, formats) comes from the API. */
export const DEFAULT_SPORT = 'FOOTBALL';
