import type { Colors } from '@/shared/theme';

import type { BadgeTier } from '../model/badges';

/** The two ends of a level's metal (#56), from the theme: the plate shades from `hi` to `lo`. */
export function metal(colors: Colors, tier: BadgeTier): { hi: string; lo: string; base: string } {
  const name = tier.toLowerCase() as Lowercase<BadgeTier>;
  return { hi: colors[`${name}-hi`], lo: colors[`${name}-lo`], base: colors[name] };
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
} as const;
