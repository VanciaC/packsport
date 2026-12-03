/**
 * Where to go once logged in, from the `next` parameter of the login and sign-up pages: back to
 * the page that sent the player there, such as a team's invitation link (US-08). Only a path of
 * this app is kept: "/join/abc", never "https://…" nor "//evil.example", which would send a
 * player who just typed their password to another site (an open redirect).
 */
export function safeNext(value: unknown): string | null {
  const text = Array.isArray(value) ? value[0] : value;
  if (typeof text !== 'string') return null;
  if (!text.startsWith('/') || text.startsWith('//') || text.startsWith('/\\')) return null;
  return text;
}
