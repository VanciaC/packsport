import { TIER_LABELS, type Badge, type BadgeFamily, type BadgeTier } from './badges';

/** What starts the atout code of a badge shown as the title of a card (#307): `badge:PEAK`. */
export const BADGE_TITLE_PREFIX = 'badge:';

/** A badge I unlocked, offered as the title of my card (#307). */
export type BadgeTitle = {
  /** The code to save as my atout: the badge's own atout when it has one, else `badge:CODE`. */
  value: string;
  title: string;
  tier: BadgeTier | null;
  family: BadgeFamily;
};

/** The levels from the rarest: a legend first, the badges without levels last. */
const RARITY: (BadgeTier | null)[] = [
  'LEGEND',
  'DIAMOND',
  'PLATINUM',
  'GOLD',
  'SILVER',
  'BRONZE',
  null,
];

/** How rare a level is: 0 for a legend, up to 6 for a badge without levels. */
export function rarity(tier: BadgeTier | null | undefined): number {
  return RARITY.indexOf(tier ?? null);
}

/** Platine and above: the titles that stand out in the list and move on the card. */
export function isRare(tier: BadgeTier | null | undefined): boolean {
  return rarity(tier) <= RARITY.indexOf('PLATINUM');
}

/**
 * The badges I unlocked, as titles for my card, the rarest first; the showcase's order among
 * equals. A badge that unlocks an atout of its own (US-56) is offered as that atout, so a title
 * picked before #307 stays the same choice.
 */
export function badgeTitles(badges: readonly Badge[]): BadgeTitle[] {
  return badges
    .flatMap((badge, index) =>
      badge.code && badge.level > 0
        ? [
            {
              index,
              value: badge.atout ?? `${BADGE_TITLE_PREFIX}${badge.code}`,
              title: badge.title,
              tier: badge.tier,
              family: badge.family,
            },
          ]
        : [],
    )
    .sort((a, b) => rarity(a.tier) - rarity(b.tier) || a.index - b.index)
    .map(({ index: _index, ...title }) => title);
}

/** The line under a title in the list: "Badge Diamant", or "Badge" for one without levels. */
export function titleDetail(tier: BadgeTier | null): string {
  return tier ? `Badge ${TIER_LABELS[tier]}` : 'Badge';
}

const TIER_NAMES: readonly string[] = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'LEGEND'];

/** A level as the API writes it, e.g. the card's `atoutTier`; null for none or one unknown here. */
export function asBadgeTier(value: string | null | undefined): BadgeTier | null {
  return value && TIER_NAMES.includes(value) ? (value as BadgeTier) : null;
}
