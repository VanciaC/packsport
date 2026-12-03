/**
 * "Social" on a phone (#233), without React: the teams and the friends in one tab, two segments.
 * The segment is in the URL (`/social?tab=amis`), so a link opens the right one.
 */

export type SocialTab = 'equipes' | 'amis';

export const SOCIAL_TABS: readonly SocialTab[] = ['equipes', 'amis'];

/** The segment a URL asks for; the teams when it names none or a wrong one. */
export function socialTab(param: string | string[] | undefined): SocialTab {
  const value = Array.isArray(param) ? param[0] : param;
  return value === 'amis' ? 'amis' : 'equipes';
}

/** A horizontal swipe longer than this, in points, changes segment. */
export const SWIPE_DISTANCE = 60;

/**
 * Whether a move is a horizontal swipe, not the start of a vertical scroll: clearly sideways,
 * at least twice as wide as tall.
 */
export function isHorizontalSwipe(dx: number, dy: number): boolean {
  return Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 2;
}

/** The segment after a swipe: left shows the next one, right the previous one. */
export function swipedTab(current: SocialTab, dx: number): SocialTab {
  if (Math.abs(dx) < SWIPE_DISTANCE) return current;
  const index = SOCIAL_TABS.indexOf(current) + (dx < 0 ? 1 : -1);
  return SOCIAL_TABS[Math.min(SOCIAL_TABS.length - 1, Math.max(0, index))];
}

/** "Amis · 2": the label of a segment, with what waits there. */
export function segmentLabel(label: string, waiting: number): string {
  return waiting > 0 ? `${label} · ${waiting}` : label;
}
