/**
 * French names of the rating categories. The API names them in English ("Teamwork"), and
 * the app is in French; the code (TEAMWORK) is stable, so it is the key. A category this map
 * does not know (a new sport, an admin-made category, US-47) keeps the API's name, and its
 * short form is built from it.
 */
const FRENCH: Record<string, { name: string; short: string }> = {
  SPEED: { name: 'Vitesse', short: 'VIT' },
  TECHNIQUE: { name: 'Technique', short: 'TEC' },
  PASSING: { name: 'Passe', short: 'PAS' },
  SHOOTING: { name: 'Frappe', short: 'FRA' },
  DEFENDING: { name: 'Défense', short: 'DÉF' },
  TEAMWORK: { name: 'Jeu collectif', short: 'COL' },
  FAIR_PLAY: { name: 'Fair-play', short: 'FP' },
};

export type CategoryLabel = { name: string; short: string };

/** "TEAMWORK" → { name: "Jeu collectif", short: "COL" }; unknown "AGILITY", "Agility" → "AGI". */
export function categoryLabel(
  code: string | undefined,
  apiName: string | undefined,
): CategoryLabel {
  const known = code ? FRENCH[code] : undefined;
  if (known) return known;
  const name = apiName?.trim() || code || '?';
  return { name, short: name.slice(0, 3).toUpperCase() };
}
