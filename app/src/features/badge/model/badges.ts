/**
 * US-35 (#56), without React: how the showcase reads the badges the API sends, in the order it
 * sends them (progression first, spec §5).
 */

export type BadgeFamily =
  'PROGRESSION' | 'REGULARITY' | 'PERFORMANCE' | 'RECOGNITION' | 'COLLECTIVE' | 'SECRET';
export type BadgeTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND' | 'LEGEND';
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
  return String(value);
}

/**
 * Where I stand on the way to the next level: "7 / 10", "+0,3 / +0,5", "6,8 / 7,0". Null when there is
 * nothing to count: a badge with one level, the top level reached, or another player's badge.
 */
export function progressText(badge: Badge): string | null {
  if (badge.measure === null || badge.next === null || badge.levels <= 1) return null;
  return `${amount(badge, Math.max(0, badge.measure))} / ${amount(badge, badge.next)}`;
}

/** How far along the bar is, 0 to 1; null without a count. */
export function progressRatio(badge: Badge): number | null {
  if (badge.measure === null || badge.next === null || badge.levels <= 1) return null;
  return Math.max(0, Math.min(1, badge.measure / badge.next));
}

/** "Or · niveau 3 sur 6", "Débloqué", "À débloquer". */
export function levelText(badge: Badge): string {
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
];

/** How high a badge stands: 0 locked, 1 unlocked with one level, then 2 (bronze) to 7 (legend). */
function rank(badge: Badge): number {
  if (badge.level === 0) return 0;
  return badge.tier ? TIERS.indexOf(badge.tier) + 2 : 1;
}

/**
 * The showcase (#56): the badges of the filter, the ones I have first, the highest level first;
 * then the ones to unlock, the closest first, the secrets still hidden last. The catalogue's own
 * order breaks the ties, so the grid doesn't reshuffle from one visit to the next.
 */
export function showcase(badges: Badge[], filter: BadgeFilter): Badge[] {
  const order = new Map(badges.map((badge, index) => [badge, index]));
  const closeness = (badge: Badge) => (badge.secret ? -1 : (progressRatio(badge) ?? 0));
  return badges
    .filter((badge) => filter === 'ALL' || badge.family === filter)
    .sort(
      (a, b) =>
        rank(b) - rank(a) ||
        (rank(a) === 0 ? closeness(b) - closeness(a) : 0) ||
        order.get(a)! - order.get(b)!,
    );
}

/** The filters with how many I unlocked out of how many there are: "Progression 7 / 11". */
export function filterCounts(
  badges: Badge[],
): { filter: BadgeFilter; label: string; unlocked: number; total: number }[] {
  const count = (list: Badge[]) => ({
    unlocked: list.filter((badge) => badge.level > 0).length,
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

export const newBadges = (badges: Badge[]) => badges.filter((badge) => badge.isNew);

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
