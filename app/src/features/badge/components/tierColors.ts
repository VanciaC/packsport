import type { Colors } from '@/shared/theme';

import type { BadgeFamily, BadgeTier } from '../model/badges';

/** The two ends of a level's metal (#56), from the theme: the plate shades from `hi` to `lo`. */
export function metal(colors: Colors, tier: BadgeTier): { hi: string; lo: string; base: string } {
  const name = tier.toLowerCase() as Lowercase<BadgeTier>;
  return { hi: colors[`${name}-hi`], lo: colors[`${name}-lo`], base: colors[name] };
}

/** The holographic colours of the mythic level (#316), in the order they run along its edge. */
export const holo = (colors: Colors): string[] => [
  colors['mythic-hi'],
  colors.mythic,
  colors['mythic-lo'],
  colors['mythic-sun'],
  colors['mythic-mint'],
];

/** The colours of a family (#316), light to dark: the inside of its emblems. */
export function familyColors(colors: Colors, family: BadgeFamily) {
  const name = family.toLowerCase() as Lowercase<BadgeFamily>;
  return {
    hi: colors[`family-${name}-hi`],
    base: colors[`family-${name}`],
    lo: colors[`family-${name}-lo`],
  };
}

/** A unique id for an SVG gradient: React's ids hold ":" that `url(#...)` would not read. */
export const svgId = (reactId: string, name: string) => `${name}${reactId.replace(/\W/g, '')}`;

/** A level's flat colour as a Tailwind class, written whole so Tailwind finds it in the code. */
export const TIER_FILL = {
  BRONZE: 'bg-bronze',
  SILVER: 'bg-silver',
  GOLD: 'bg-gold',
  PLATINUM: 'bg-platinum',
  DIAMOND: 'bg-diamond',
  LEGEND: 'bg-legend',
  MYTHIC: 'bg-mythic',
} as const;
