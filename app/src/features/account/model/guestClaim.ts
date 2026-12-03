/** The page of a guest's link (US-52), as the app opens it: /claim/{token}. */
export function claimPath(token: string): string {
  return `/claim/${encodeURIComponent(token)}`;
}

/** "10 décembre": until when a guest's link works. */
export function claimDeadline(expiresAt: string | undefined): string | null {
  if (!expiresAt) return null;
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}
