import type { PickedCenter } from '@/features/center';

import { formatDay, LOCATION_MAX, playedAt } from './newMatch';

/**
 * "Défier une équipe" (US-53), without React: a team of mine challenges another team to a match
 * to come; it accepts or declines, and accepting creates the match.
 */

/** The team challenged, as found by a full handle. */
export type Opponent = {
  id: string;
  name: string;
  handle: string;
  /** The team's crest and colour (#175), for its line; none in a draft kept from before. */
  crestUrl?: string | null;
  color?: string | null;
};

export type ChallengeForm = {
  /** The team of mine that challenges. */
  teamId: string | null;
  opponent: Opponent | null;
  /** "JJ/MM/AAAA", as typed. */
  date: string;
  /** "HH:MM", as typed. */
  time: string;
  /** A center's label, or free text (#89). */
  location: string;
  /** The center picked from the list, or null. */
  center: PickedCenter | null;
  playersPerSide: number;
};

/** A new form: one week from today at 19:00, the sport's default format. */
export function freshChallenge(
  teamId: string | null,
  playersPerSide: number,
  now: Date = new Date(),
): ChallengeForm {
  const nextWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
  return {
    teamId,
    opponent: null,
    date: formatDay(nextWeek),
    time: '19:00',
    location: '',
    center: null,
    playersPerSide,
  };
}

/** Why the challenge can't be sent yet, or null. */
export function challengeProblem(form: ChallengeForm, now: Date = new Date()): string | null {
  if (!form.teamId) return 'Choisis ton équipe.';
  if (!form.opponent) return 'Trouve l’équipe à défier par son identifiant.';
  if (form.opponent.id === form.teamId) return 'Une équipe ne peut pas se défier elle-même.';
  const at = playedAt(form.date, form.time);
  if (!at) return 'Indique la date (JJ/MM/AAAA) et l’heure (HH:MM) du match.';
  if (at.getTime() <= now.getTime()) return 'Un défi, c’est pour un match à venir.';
  if (form.location.trim().length > LOCATION_MAX) {
    return `Le lieu fait ${LOCATION_MAX} caractères maximum.`;
  }
  return null;
}

/** The body of POST /api/teams/{teamId}/challenges. Call only once `challengeProblem` is null. */
export function challengeRequest(form: ChallengeForm) {
  return {
    opponentTeamId: form.opponent!.id,
    playedAt: playedAt(form.date, form.time)!.toISOString(),
    location: form.location.trim() || undefined,
    centerId: form.center?.id,
    playersPerSide: form.playersPerSide,
  };
}

type Status = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';

/** What became of a challenge my team sent, in a few words. */
/**
 * The badge in the corner of a challenge (#289): where it stands, for a team that received it
 * (`received`) or sent it.
 */
export function challengeBadge(
  status: Status | undefined,
  received: boolean,
): { label: string; tone: 'brand' | 'success' | 'danger' | 'muted' } {
  switch (status) {
    case 'ACCEPTED':
      return { label: 'Match créé', tone: 'success' };
    case 'DECLINED':
      return { label: 'Refusé', tone: 'danger' };
    case 'EXPIRED':
      return { label: 'Expiré', tone: 'muted' };
    default:
      return received
        ? { label: 'Défi reçu', tone: 'brand' }
        : { label: 'En attente', tone: 'muted' };
  }
}

export function sentStatusText(status: Status | undefined, opponent: string): string {
  switch (status) {
    case 'ACCEPTED':
      return `${opponent} a accepté : le match est créé.`;
    case 'DECLINED':
      return `${opponent} a refusé.`;
    case 'EXPIRED':
      return 'Expiré : pas de réponse avant le match.';
    default:
      return `En attente de la réponse de ${opponent}.`;
  }
}
