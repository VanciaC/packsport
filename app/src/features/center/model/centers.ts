/**
 * The centers a match is played at (#89), without React. A center is picked from the list, or the
 * place is typed freely when it is not there.
 */

/** A center picked from the list: its id, and what the location field shows. */
export type PickedCenter = { id: string; label: string };

/** The API answers nothing below this. */
export const SEARCH_MIN = 2;

/** Suggestions shown under the field: the API sends up to 20, a few are enough to pick from. */
export const SUGGESTIONS = 5;

/** The text worth searching, or null: too short, or the label of the center already picked. */
export function searchableText(text: string, picked: PickedCenter | null): string | null {
  const query = text.trim();
  if (query.length < SEARCH_MIN) return null;
  if (picked && picked.label === text) return null;
  return query;
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * "Le Five, Créteil", or the name alone when it already says the city: the same label the API
 * gives the match (CenterSummary.label).
 */
export function centerLabel(center: { name: string; city: string }): string {
  return plain(center.name).includes(plain(center.city))
    ? center.name
    : `${center.name}, ${center.city}`;
}

/** "Créteil · 4 terrains": under a center's name in the suggestions. */
export function centerDetail(center: {
  city: string;
  postalCode?: string | null;
  pitchCount: number;
}) {
  const where = center.postalCode ? `${center.city} (${center.postalCode})` : center.city;
  return `${where} · ${center.pitchCount} terrain${center.pitchCount > 1 ? 's' : ''}`;
}
