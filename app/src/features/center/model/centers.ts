/**
 * The centers a match is played at (#89), without React. A center is picked from the list, or the
 * place is typed freely when it is not there.
 */

/** A center picked from the list: its id, and what the location field shows. */
export type PickedCenter = { id: string; label: string };

/** The API answers nothing below this (#292). */
export const SEARCH_MIN = 3;

/** Suggestions shown before the list scrolls; the API sends up to 20, best first (#292). */
export const SUGGESTIONS_SHOWN = 5;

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

/** A piece of a center's name, `match` when it is what the player typed. */
export type Highlight = { text: string; match: boolean };

/**
 * A center's name cut where it matches the search (#292), to show those letters in bold: each
 * word of the search, accents and case aside, at the start of a word of the name if it is there,
 * else anywhere in it. A word found nowhere (a typo the API forgave) marks nothing.
 */
export function highlight(name: string, query: string): Highlight[] {
  // One folded character per character of the name, so positions match.
  const folded = [...name].map((char) => plain(char) || ' ').join('');
  const marked = new Array<boolean>(folded.length).fill(false);
  for (const word of plain(query).split(' ').filter(Boolean)) {
    const atWordStart = new RegExp(`(^|[^a-z0-9])${escape(word)}`).exec(folded);
    const start = atWordStart ? atWordStart.index + atWordStart[1].length : folded.indexOf(word);
    if (start < 0) continue;
    for (let i = start; i < start + word.length; i++) marked[i] = true;
  }
  const chars = [...name];
  const pieces: Highlight[] = [];
  chars.forEach((char, i) => {
    const last = pieces[pieces.length - 1];
    if (last && last.match === marked[i]) last.text += char;
    else pieces.push({ text: char, match: marked[i] });
  });
  return pieces;
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
