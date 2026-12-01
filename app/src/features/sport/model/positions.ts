/**
 * French names of the positions a sport offers (US-03). The API gives English defaults; the
 * app translates them by code, as it does for the rating categories. An unknown code (a sport
 * added after this release) falls back to the API's name.
 */
const POSITION_LABELS: Record<string, string> = {
  GOALKEEPER: 'Gardien',
  DEFENDER: 'Défenseur',
  MIDFIELDER: 'Milieu',
  FORWARD: 'Attaquant',
  VERSATILE: 'Polyvalent',
};

export function positionLabel(code: string, apiName?: string): string {
  return POSITION_LABELS[code] ?? apiName ?? code;
}
