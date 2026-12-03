/** The page of a team's invitation link (US-08), as the app opens it: /join/{token}. */
export function joinPath(token: string): string {
  return `/join/${encodeURIComponent(token)}`;
}
