/** A tag is 3 capital letters or digits (US-01), typed in any case. */
const FULL_HANDLE = /^(.+?)\s*#\s*([a-z0-9]{3})$/i;

/**
 * The full handle typed ("hugo # k7q" → "hugo#K7Q"), or null while it is not one: a name alone
 * or a partial tag finds nobody (US-60), so nothing is asked of the API before it is complete.
 */
export function fullHandle(text: string): string | null {
  const match = FULL_HANDLE.exec(text.trim());
  if (!match) return null;
  return `${match[1].trim()}#${match[2].toUpperCase()}`;
}
