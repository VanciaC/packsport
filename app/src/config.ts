/**
 * Where the API lives. `EXPO_PUBLIC_*` variables are inlined at build time, like Vite's
 * `VITE_*` ones: set EXPO_PUBLIC_API_URL for another environment. The default is the API
 * started by `make api`. On an Android emulator, use http://10.0.2.2:8080 instead.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8080';

/** The only sport of the MVP. Its configuration (categories, formats) comes from the API. */
export const DEFAULT_SPORT = 'FOOTBALL';
