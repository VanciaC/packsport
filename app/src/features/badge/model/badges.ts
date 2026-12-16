/**
 * US-35 (#56), without React: how the showcase reads the badges the API sends, in the order it
 * sends them (progression first, spec §5).
 */

export type BadgeFamily =
  'PROGRESSION' | 'REGULARITY' | 'PERFORMANCE' | 'RECOGNITION' | 'COLLECTIVE' | 'SECRET';
/** The six levels, then the mythic one (#316), kept for the feats. */
export type BadgeTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND' | 'LEGEND' | 'MYTHIC';
/** How a badge counts: matches, a rise of the rating in tenths, a rating in tenths. */
export type BadgeUnit = 'COUNT' | 'GAIN' | 'RATING';

/** A badge as the API sends it, its fields filled. */
export type Badge = {
  /** Null for a secret badge still locked. */
  code: string | null;
  title: string;
  family: BadgeFamily;
  /** 0 while locked. */
  level: number;
  levels: number;
  /** The level reached; a feat is MYTHIC before it is reached too. */
  tier: BadgeTier | null;
  unit: BadgeUnit;
  goal: string;
  /** Where I stand; null on another player's profile. */
  measure: number | null;
  next: number | null;
  secret: boolean;
  atout: string | null;
  unlockedAt: string | null;
  isNew: boolean;
  /** Why I have it, and what the app says about it (#315); null while locked, or on a profile. */
  reason: string | null;
  comment: string | null;
  /**
   * How rare it is (#316): the percentage of players at my level or above, or who have it at all
   * while locked; null with too few players, or for a secret badge still hidden.
   */
  share: number | null;
};

export const FAMILY_LABELS: Record<BadgeFamily, string> = {
  PROGRESSION: 'Progression',
  REGULARITY: 'Régularité',
  PERFORMANCE: 'Performances',
  RECOGNITION: 'Reconnaissance',
  COLLECTIVE: 'Collectif',
  SECRET: 'Secrets',
};

export const TIER_LABELS: Record<BadgeTier, string> = {
  BRONZE: 'Bronze',
  SILVER: 'Argent',
  GOLD: 'Or',
  PLATINUM: 'Platine',
  DIAMOND: 'Diamant',
  LEGEND: 'Légende',
  MYTHIC: 'Mythique',
};

/** The families in the order of the badges, each with its badges. */
export function byFamily(badges: Badge[]): { family: BadgeFamily; badges: Badge[] }[] {
  const groups: { family: BadgeFamily; badges: Badge[] }[] = [];
  for (const badge of badges) {
    const group = groups.find((candidate) => candidate.family === badge.family);
    if (group) group.badges.push(badge);
    else groups.push({ family: badge.family, badges: [badge] });
  }
  return groups;
}

/** A value in the badge's unit: 6, "+0,5" for a rise, "7,5" for a rating. */
function amount(badge: Badge, value: number): string {
  const tenths = `${Math.floor(value / 10)},${value % 10}`;
  if (badge.unit === 'GAIN') return `+${tenths}`;
  if (badge.unit === 'RATING') return tenths;
  return grouped(value);
}

/** "1 000": the thousands apart, with the narrow space French uses. */
const grouped = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, '\u202f');

/** A feat (#316): one level, the mythic one. */
export const isMythic = (badge: Badge) => badge.tier === 'MYTHIC';

/** A badge whose way to the next level can be counted: not one that is simply done or not. */
const counts = (badge: Badge) => badge.levels > 1 || isMythic(badge);

/**
 * Where I stand on the way to the next level: "7 / 10", "+0,3 / +0,5", "6,8 / 7,0", "412 / 1 000"
 * for a feat. Null when there is nothing to count: another badge with one level, the top level
 * reached, or another player's badge.
 */
export function progressText(badge: Badge): string | null {
  if (badge.measure === null || badge.next === null || !counts(badge)) return null;
  return `${amount(badge, Math.max(0, badge.measure))} / ${amount(badge, badge.next)}`;
}

/** How far along the bar is, 0 to 1; null without a count. */
export function progressRatio(badge: Badge): number | null {
  if (badge.measure === null || badge.next === null || !counts(badge)) return null;
  return Math.max(0, Math.min(1, badge.measure / badge.next));
}

/** "Or · niveau 3 sur 6", "Débloqué", "À débloquer"; "Mythique" for a feat. */
export function levelText(badge: Badge): string {
  if (isMythic(badge)) return badge.level > 0 ? 'Mythique' : 'Mythique · à débloquer';
  if (badge.level === 0) return badge.secret ? 'Secret' : 'À débloquer';
  if (!badge.tier) return 'Débloqué';
  return `${TIER_LABELS[badge.tier]} · niveau ${badge.level} sur ${badge.levels}`;
}

/** The filter of the showcase: every badge, or one family. */
export type BadgeFilter = 'ALL' | BadgeFamily;

export const TIERS: readonly BadgeTier[] = [
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'DIAMOND',
  'LEGEND',
  'MYTHIC',
];

/** The levels of a badge that has them, bronze to legend. */
export const LEVEL_TIERS = TIERS.slice(0, 6);

/** The filter by level (#315): one level, or the unlocked badges that have none. */
export type TierFilter = BadgeTier | 'SINGLE';

/**
 * An unlocked badge of that level; every badge, locked ones included, without a filter. The feats
 * show locked too (#316): there are few, and they are goals to look at.
 */
export function ofTier(badge: Badge, tier: TierFilter | null): boolean {
  if (tier === null) return true;
  if (tier === 'MYTHIC') return isMythic(badge);
  return badge.level > 0 && (badge.tier ?? 'SINGLE') === tier;
}

/** How high a badge stands: 0 locked, 1 unlocked with one level, then 2 (bronze) to 8 (mythic). */
export function rank(badge: Badge): number {
  if (badge.level === 0) return 0;
  return badge.tier ? TIERS.indexOf(badge.tier) + 2 : 1;
}

/**
 * The showcase (#56): the badges of the filter, the ones I have first, the highest level first;
 * then the ones to unlock, the closest first, the secrets still hidden last. The catalogue's own
 * order breaks the ties, so the grid doesn't reshuffle from one visit to the next.
 */
export function showcase(
  badges: Badge[],
  filter: BadgeFilter,
  tier: TierFilter | null = null,
): Badge[] {
  const order = new Map(badges.map((badge, index) => [badge, index]));
  const closeness = (badge: Badge) => (badge.secret ? -1 : (progressRatio(badge) ?? 0));
  return badges
    .filter((badge) => (filter === 'ALL' || badge.family === filter) && ofTier(badge, tier))
    .sort(
      (a, b) =>
        rank(b) - rank(a) ||
        (rank(a) === 0 ? closeness(b) - closeness(a) : 0) ||
        order.get(a)! - order.get(b)!,
    );
}

/**
 * The filters with how many I unlocked out of how many there are: "Progression 7 / 11"; with a
 * level chosen (#315), how many I have at that level.
 */
export function filterCounts(
  badges: Badge[],
  tier: TierFilter | null = null,
): { filter: BadgeFilter; label: string; unlocked: number; total: number }[] {
  const count = (list: Badge[]) => ({
    unlocked: list.filter((badge) => badge.level > 0 && ofTier(badge, tier)).length,
    total: list.length,
  });
  return [
    { filter: 'ALL' as BadgeFilter, label: 'Tous', ...count(badges) },
    ...byFamily(badges).map(({ family, badges: inFamily }) => ({
      filter: family as BadgeFilter,
      label: FAMILY_LABELS[family],
      ...count(inFamily),
    })),
  ];
}

/** How many unlocked badges reached each level, and how many of one level are unlocked. */
export function tierCounts(badges: Badge[]): { tiers: Record<BadgeTier, number>; single: number } {
  const tiers = Object.fromEntries(TIERS.map((tier) => [tier, 0])) as Record<BadgeTier, number>;
  let single = 0;
  for (const badge of badges) {
    if (badge.level === 0) continue;
    if (badge.tier) tiers[badge.tier] += 1;
    else single += 1;
  }
  return { tiers, single };
}

/** How many badges stand out on a profile (#328). */
export const FEATURED = 3;

/** Badges of one level; `tier` is null for the ones without levels. */
export type TierGroup = { tier: BadgeTier | null; badges: Badge[] };

/**
 * A player's badges on their profile (#328): the rarest few apart, then the others by level, the
 * rarest level first and the badges without levels last.
 */
export function profileShowcase(badges: Badge[]): { featured: Badge[]; others: TierGroup[] } {
  const sorted = showcase(
    badges.filter((badge) => badge.level > 0),
    'ALL',
  );
  const others: TierGroup[] = [];
  for (const badge of sorted.slice(FEATURED)) {
    const last = others.at(-1);
    if (last && last.tier === badge.tier) last.badges.push(badge);
    else others.push({ tier: badge.tier, badges: [badge] });
  }
  return { featured: sorted.slice(0, FEATURED), others };
}

export const newBadges = (badges: Badge[]) => badges.filter((badge) => badge.isNew);

/** "Aucun badge Diamant dans Progression.": a level I have nothing at yet. */
export function emptyTierText(tier: TierFilter, filter: BadgeFilter): string {
  const level = tier === 'SINGLE' ? 'sans palier' : TIER_LABELS[tier];
  const where = filter === 'ALL' ? '' : ` dans ${FAMILY_LABELS[filter]}`;
  return `Pas encore de badge ${level}${where}. Il ne tient qu’à toi.`;
}

/** "0,1 % des joueurs", on the tile of a feat. */
export const rarityShort = (share: number) => `${String(share).replace('.', ',')} % des joueurs`;

/**
 * How rare a badge is (#316): "Possédé par 12,5 % des joueurs", at my level or above for one with
 * levels. Null when the share is not known.
 */
export function rarityText(badge: Badge): string | null {
  if (badge.share === null) return null;
  if (badge.share === 0) return 'Personne ne l’a encore';
  return badge.levels > 1 && badge.level > 1
    ? `${rarityShort(badge.share)} sont arrivés à ce niveau`
    : `Possédé par ${rarityShort(badge.share)}`;
}

/** The row of "Du nouveau !": "Nouveau badge !" with its name, or how many. */
export function badgeNews(
  badges: Badge[],
): { label: string; detail: string; count: number } | null {
  const fresh = newBadges(badges);
  if (fresh.length === 0) return null;
  if (fresh.length === 1) {
    const [badge] = fresh;
    return {
      label: 'Nouveau badge !',
      detail: badge.tier ? `${badge.title} · ${TIER_LABELS[badge.tier]}` : badge.title,
      count: 1,
    };
  }
  return {
    label: `${fresh.length} nouveaux badges`,
    detail: 'Va voir ta vitrine',
    count: fresh.length,
  };
}
