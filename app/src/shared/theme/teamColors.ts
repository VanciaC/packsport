/**
 * The ten colours a captain picks for their team (US-07): the fill of its crest and the band of
 * its card, with the colour of what sits on it (the shield, initials). The same in both themes:
 * a team's colour is part of its identity, like a jersey. Black and white keep a border where
 * they are drawn, so they stay visible on a page of the same tone.
 *
 * Every `on` colour reaches 4.5:1 on its fill (teamColors.test.ts).
 */
export const teamColorCodes = [
  'RED',
  'ORANGE',
  'YELLOW',
  'GREEN',
  'SKY_BLUE',
  'BLUE',
  'PURPLE',
  'PINK',
  'BLACK',
  'WHITE',
] as const;

export type TeamColorCode = (typeof teamColorCodes)[number];

export type TeamColorSwatch = {
  /** The colour itself. */
  fill: string;
  /** Text or icon drawn on the fill. */
  on: string;
  /** Its name in the picker, read by screen readers. */
  label: string;
};

const NIGHT = '#0B1230';
const LIGHT = '#FFFFFF';

export const teamColors: Record<TeamColorCode, TeamColorSwatch> = {
  RED: { fill: '#D7263D', on: LIGHT, label: 'Rouge' },
  ORANGE: { fill: '#F5821F', on: NIGHT, label: 'Orange' },
  YELLOW: { fill: '#FFD23F', on: NIGHT, label: 'Jaune' },
  GREEN: { fill: '#1A7F45', on: LIGHT, label: 'Vert' },
  SKY_BLUE: { fill: '#4FC3F7', on: NIGHT, label: 'Bleu ciel' },
  BLUE: { fill: '#2459C9', on: LIGHT, label: 'Bleu' },
  PURPLE: { fill: '#7A3FC4', on: LIGHT, label: 'Violet' },
  PINK: { fill: '#F06292', on: NIGHT, label: 'Rose' },
  BLACK: { fill: '#14161F', on: LIGHT, label: 'Noir' },
  WHITE: { fill: '#F7F8FC', on: NIGHT, label: 'Blanc' },
};

/** A team's colour, or null when it has none (or one the app does not know yet). */
export function teamColor(code: string | null | undefined): TeamColorSwatch | null {
  return code && code in teamColors ? teamColors[code as TeamColorCode] : null;
}
