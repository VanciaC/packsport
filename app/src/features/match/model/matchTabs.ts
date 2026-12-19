import { anchors } from '@/shared/links';

/**
 * The two tabs of "Mes matchs", without React: "À venir" (challenges and matches before kickoff)
 * and "Joués" (matches to confirm, contested scores and the history). What belongs to which is decided by the date
 * alone, so a match goes from one to the other at kickoff.
 */

export type MatchTab = 'upcoming' | 'played';

export const MATCH_TABS: readonly MatchTab[] = ['upcoming', 'played'];

type Dated = { playedAt?: string | null };

/** Kickoff has not passed. A match without a date is not to come. */
export function isUpcoming(match: Dated, now: Date = new Date()): boolean {
  return Boolean(match.playedAt) && Date.parse(match.playedAt!) > now.getTime();
}

/** The matches to come, soonest first, and the others in the order given (latest first). */
export function splitMatches<T extends Dated>(
  matches: readonly T[],
  now: Date = new Date(),
): { upcoming: T[]; played: T[] } {
  return {
    upcoming: matches
      .filter((match) => isUpcoming(match, now))
      .sort((a, b) => Date.parse(a.playedAt!) - Date.parse(b.playedAt!)),
    played: matches.filter((match) => !isUpcoming(match, now)),
  };
}

type SentChallenge = Dated & { status?: string; matchId?: string | null };

/**
 * The challenges my teams sent that are still worth showing: none once the date has passed, as
 * the match can no longer take place, and not an accepted one whose match is in my list already.
 */
export function sentToShow<T extends SentChallenge>(
  sent: readonly T[],
  myMatchIds: ReadonlySet<string>,
  now: Date = new Date(),
): T[] {
  return sent.filter(
    (challenge) =>
      isUpcoming(challenge, now) &&
      !(challenge.status === 'ACCEPTED' && challenge.matchId && myMatchIds.has(challenge.matchId)),
  );
}

/**
 * The tab a link to a section opens (`?focus=`, from "Du nouveau !" or a push), or null for a
 * link to none. Match invitations are in both: the ones to come first. #393: a link to one row
 * (`challenge-<id>`, `match-invitation-<match id>`...) opens the tab that row is in.
 */
export function focusTab(
  focus: string | undefined,
  invitations: readonly { matchId?: string; played?: boolean }[],
): MatchTab | null {
  if (!focus) return null;
  if (focus === anchors.challenges || focus.startsWith(anchors.challenge(''))) return 'upcoming';
  if (
    focus === anchors.opponentRequests ||
    focus.startsWith(anchors.opponentRequest('')) ||
    focus === 'score-contests' ||
    focus === 'follow-ups'
  ) {
    return 'played';
  }
  if (focus.startsWith(anchors.matchInvitation(''))) {
    const invitation = invitations.find(
      ({ matchId }) => focus === anchors.matchInvitation(matchId ?? ''),
    );
    return invitation?.played ? 'played' : 'upcoming';
  }
  if (focus === anchors.matchInvitations) {
    return invitations.length > 0 && invitations.every((invitation) => invitation.played)
      ? 'played'
      : 'upcoming';
  }
  return null;
}

/** The tab the page opens on: where an answer is waited for, else the matches to come if any. */
export function firstTab({
  toAnswer,
  upcoming,
}: {
  /** How many requests wait for an answer in each tab. */
  toAnswer: Record<MatchTab, number>;
  /** How many matches and challenges are to come. */
  upcoming: number;
}): MatchTab {
  if (toAnswer.upcoming > 0) return 'upcoming';
  if (toAnswer.played > 0) return 'played';
  return upcoming > 0 ? 'upcoming' : 'played';
}

/** "Aujourd’hui", "Demain", "Dans 7 jours": calendar days until kickoff, in the player's time zone. */
export function kickoffIn(playedAt: string, now: Date = new Date()): string {
  const at = new Date(playedAt);
  const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((day(at) - day(now)) / 86_400_000);
  if (days <= 0) return 'Aujourd’hui';
  return days === 1 ? 'Demain' : `Dans ${days} jours`;
}
