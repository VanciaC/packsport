import { countdown } from '@/shared/ui';

import { shortDate } from './cardPeriod';

/** The latest match whose ratings the player cannot see yet (RG-04), from the card. */
export type LockedMatch = {
  playedAt: string;
  closesAt: string;
  rated: number;
  required: number;
};

/**
 * The lock as the API sends it (every field optional in the generated types), or null when the
 * card has none or it is incomplete.
 */
export function lockOf(
  raw:
    { playedAt?: string; closesAt?: string; rated?: number; required?: number } | null | undefined,
): LockedMatch | null {
  if (!raw?.playedAt || !raw.closesAt || raw.required === undefined) return null;
  return {
    playedAt: raw.playedAt,
    closesAt: raw.closesAt,
    rated: raw.rated ?? 0,
    required: raw.required,
  };
}

/**
 * What "Mon Pack" says about a locked match (RG-04, #43): the match counts in no period until
 * the player rates enough players in it, or until rating closes. "Note encore 2 joueurs pour
 * voir tes notes. Sinon, elles comptent à la clôture des notes, dans 70 h."
 */
export function lockedMatchText(
  lock: LockedMatch,
  now: Date = new Date(),
): { title: string; detail: string } {
  const left = Math.max(1, lock.required - lock.rated);
  const players = left > 1 ? `${left} joueurs` : '1 joueur';
  return {
    title: `Tes notes du ${shortDate(lock.playedAt)} t’attendent`,
    detail:
      `Note encore ${players} de ce match pour les voir. ` +
      `Sinon, elles comptent à la clôture des notes, dans ${countdown(lock.closesAt, now).left}.`,
  };
}
