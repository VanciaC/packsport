import type { IconName } from '@/shared/ui';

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

/**
 * #359: what a position is about, under its name in "Mon jeu", and its picture. An unknown code
 * has neither.
 */
const POSITION_LOOKS: Record<string, { detail: string; icon: IconName }> = {
  GOALKEEPER: { detail: 'Les arrêts et les relances', icon: 'shield' },
  DEFENDER: { detail: 'Les duels et les interceptions', icon: 'crest' },
  MIDFIELDER: { detail: 'Les passes et le jeu', icon: 'assist' },
  FORWARD: { detail: 'Les appels et les buts', icon: 'target' },
  VERSATILE: { detail: 'Partout où l’équipe a besoin', icon: 'shuffle' },
};

export function positionLook(code: string): { detail?: string; icon?: IconName } {
  return POSITION_LOOKS[code] ?? {};
}

export function positionLabel(code: string, apiName?: string): string {
  return POSITION_LABELS[code] ?? apiName ?? code;
}
