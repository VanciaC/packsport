import { rank, type Badge } from './badges';

/**
 * The unlock ceremony (#315), without React: which badges it plays, in which order, and how big a
 * show each one gets.
 */

/** Played one by one at most; beyond, they are only in the recap (36 at a regular's first visit). */
export const MAX_PLAYED = 5;

/** A badge at a level: the same one is news again when it goes up. */
export const unlockKey = (badge: Badge) => `${badge.code}:${badge.level}`;

/**
 * `played`: the rarest ones, the rarest last, as the climax. `all`: every new badge, the rarest
 * first, for the recap. The showcase's order breaks the ties.
 */
export function ceremony(fresh: readonly Badge[]): { played: Badge[]; all: Badge[] } {
  const all = fresh
    .map((badge, index) => ({ badge, index }))
    .sort((a, b) => rank(b.badge) - rank(a.badge) || a.index - b.index)
    .map(({ badge }) => badge);
  return { played: all.slice(0, MAX_PLAYED).reverse(), all };
}

export type Show = {
  /** How long the emblem trembles before it bursts, in ms. */
  charge: number;
  rays: number;
  sparks: number;
  /** Shockwaves at the burst. */
  waves: 1 | 2;
  /** The whole stage shakes at the burst. */
  quake: boolean;
  /** Confetti falling over the stage. */
  confetti: number;
};

/** From a badge without levels to a feat: each one longer to come, and brighter. */
const SHOWS: readonly Show[] = [
  { charge: 350, rays: 8, sparks: 14, waves: 1, quake: false, confetti: 0 },
  { charge: 350, rays: 8, sparks: 14, waves: 1, quake: false, confetti: 0 },
  { charge: 420, rays: 10, sparks: 18, waves: 1, quake: false, confetti: 0 },
  { charge: 520, rays: 12, sparks: 22, waves: 1, quake: false, confetti: 0 },
  { charge: 640, rays: 14, sparks: 26, waves: 2, quake: false, confetti: 0 },
  { charge: 800, rays: 16, sparks: 32, waves: 2, quake: true, confetti: 0 },
  { charge: 1150, rays: 20, sparks: 40, waves: 2, quake: true, confetti: 36 },
  { charge: 1400, rays: 24, sparks: 48, waves: 2, quake: true, confetti: 48 },
];

/** The show of a badge, by how high it stands. */
export function showOf(badge: Badge): Show {
  return SHOWS[Math.max(0, rank(badge) - 1)]!;
}
