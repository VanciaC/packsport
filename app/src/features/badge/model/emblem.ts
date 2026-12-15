import type { BadgeFamily, BadgeTier } from './badges';
import { TIERS } from './badges';

/**
 * The drawing of an emblem (#316), without React: its shapes, in a crest 100 units wide whose middle
 * is at (50, 56). The family gives the shape, the level what is added around it.
 */

/** One shape per family: an arrow up, a cog, a flame, a crown, a hexagon, an eye. */
export const CRESTS: Record<BadgeFamily, string> = {
  PROGRESSION: 'M50 0 L95 32 V108 L50 88 L5 108 V32 Z',
  REGULARITY: 'M30 2 H70 L97 29 V83 L70 110 H30 L3 83 V29 Z',
  PERFORMANCE:
    'M50 0 C60 18 95 26 95 62 C95 90 74 105 50 111 C26 105 5 90 5 62 C5 42 18 38 20 14 C34 24 44 18 50 0 Z',
  RECOGNITION:
    'M50 6 C62 17 80 16 95 10 V54 C95 82 74 99 50 110 C26 99 5 82 5 54 V10 C20 16 38 17 50 6 Z',
  COLLECTIVE: 'M50 0 L97 27 V84 L50 111 L3 84 V27 Z',
  SECRET: 'M50 0 C72 20 97 30 97 56 C97 82 72 92 50 111 C28 92 3 82 3 56 C3 30 28 20 50 0 Z',
};

/** What each level adds around the crest, so that it can be told from its outline alone. */
export function ornaments(tier: BadgeTier | null) {
  const rank = tier ? TIERS.indexOf(tier) : -1;
  const mythic = tier === 'MYTHIC';
  return {
    /** From gold, the inside takes the family's colour; bronze and silver are all metal. */
    coloured: rank >= 2,
    /** Feathers on each side, from platinum: one more at each level. None for a feat. */
    feathers: rank >= 3 && !mythic ? rank - 1 : 0,
    gems: rank >= 4 && !mythic,
    stars: tier === 'LEGEND' || mythic,
    blades: mythic,
  };
}

/**
 * The box every emblem is drawn in, in the crest's units: room for the wings, the blades and the
 * stars. The same size for all, so they line up; without stars the crest sits in its middle.
 */
export const BOX = { width: 152, height: 166 } as const;

export function viewBox(tier: BadgeTier | null): { x: number; y: number } {
  return { x: -26, y: ornaments(tier).stars ? -40 : -27 };
}

/** The feathers of the left wing, from the top one; the right wing is its mirror. */
export const feathers = (count: number): string[] =>
  Array.from(
    { length: count },
    (_, i) =>
      `M0 ${i * 9 - 14} L${-24 + i * 3} ${i * 9 - 30} L${-16 + i * 2} ${i * 9 - 10} L0 ${i * 9 - 2} Z`,
  );

/** The gems of a diamond badge and a legend: on top and on the sides, clear of the picture. */
export const GEMS: string[] = [
  [50, 4],
  [8, 56],
  [92, 56],
].map(([x, y]) => `M${x} ${y! - 8} L${x! + 6} ${y} L${x} ${y! + 8} L${x! - 6} ${y} Z`);

/** The blades of light of a feat, around the crest: their angle and their length. */
export const BLADES: readonly { angle: number; length: number }[] = [
  { angle: 45, length: 78 },
  { angle: 90, length: 66 },
  { angle: 135, length: 76 },
  { angle: 180, length: 68 },
  { angle: 225, length: 76 },
  { angle: 270, length: 66 },
  { angle: 315, length: 78 },
];

/** Three stars above the crest, as on a champion's shirt; bigger for a feat. */
export function stars(mythic: boolean): { x: number; y: number; r: number; angle: number }[] {
  return mythic
    ? [
        { x: 19, y: -6, r: 12, angle: -20 },
        { x: 81, y: -6, r: 12, angle: 20 },
        { x: 50, y: -18, r: 18, angle: 0 },
      ]
    : [
        { x: 23, y: -6, r: 10, angle: -20 },
        { x: 77, y: -6, r: 10, angle: 20 },
        { x: 50, y: -16, r: 14.5, angle: 0 },
      ];
}

/** A five-pointed star: its outline, and the lit half of each of its points. */
export function star(radius: number): { outline: string; lit: string } {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? radius * 0.44 : radius;
    return `${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`;
  });
  return {
    outline: `M${points.join('L')}Z`,
    lit: [0, 2, 4, 6, 8].map((i) => `M0 0L${points[i]}L${points[i + 1]}Z`).join(''),
  };
}
