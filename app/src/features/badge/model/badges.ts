import type { IconName } from '@/shared/ui';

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

/** "Or · niveau 3 sur 3", "Débloqué", "À débloquer". */
export function levelText(badge: Badge): string {
  if (badge.level === 0) return badge.secret ? 'Secret' : 'À débloquer';
  if (!badge.tier) return 'Débloqué';
  return `${TIER_LABELS[badge.tier]} · niveau ${badge.level} sur ${badge.levels}`;
}

const ICONS: Record<string, IconName> = {
  HARD_WORK: 'target',
  LUCID: 'target',
  SELF_AWARE: 'target',
  MATCHES: 'calendar',
  GLOBE_TROTTER: 'pin',
  TRAVELLER: 'pin',
  HOME_GROUND: 'pin',
  EARLY_BIRD: 'clock',
  NIGHT_OWL: 'clock',
  ASSISTS: 'assist',
  PLAYMAKER: 'assist',
  COMPLETE: 'assist',
  WINS: 'trophy',
  WIN_STREAK: 'trophy',
  UNBEATEN: 'shield',
  CLEAN_SHEET: 'shield',
  ROCK: 'shield',
  ROCKET: 'boot',
  MAGICIAN: 'boot',
  CONDUCTOR: 'assist',
  GUNNER: 'ball',
  CELEBRITY: 'team',
  WELL_KNOWN: 'team',
  TEAMMATE: 'check',
  DILIGENT: 'check',
  RECRUIT: 'user-plus',
  NETWORK: 'user-plus',
  ARMBAND: 'trophy',
  CAPTAIN: 'trophy',
};

const FAMILY_ICONS: Record<BadgeFamily, IconName> = {
  PROGRESSION: 'trend-up',
  REGULARITY: 'calendar',
  PERFORMANCE: 'ball',
  RECOGNITION: 'star',
  COLLECTIVE: 'team',
  SECRET: 'eye-off',
};

export function badgeIcon(badge: Badge): IconName {
  return (badge.code && ICONS[badge.code]) || FAMILY_ICONS[badge.family];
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
