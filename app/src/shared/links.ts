/**
 * Where a piece of news opens (#393): the page, and the exact place on it. The rows of "Du
 * nouveau !" and the pages' `ScrollAnchor`s use these names; the pushes build the same URLs on
 * the server (`NewsTargets`), and both sides test the same strings.
 */

type Side = 'A' | 'B';

/** The ids of the places a link can open a page at (`?focus=`). */
export const anchors = {
  /** The match's scoreboard, where the score is confirmed or contested. */
  score: 'score',
  /** A side's stats sheet. */
  stats: (side: Side) => `stats-${side}`,
  /** A player's declared stats, to accept or correct. */
  declaration: (playerId: string) => `declaration-${playerId}`,
  /** The first declared stats of the page, when the link does not know whose. */
  firstDeclaration: 'declarations',
  /** My own stats, asked by my side's manager (#373). */
  myStats: 'my-stats',
  matchInvitations: 'match-invitations',
  matchInvitation: (matchId: string) => `match-invitation-${matchId}`,
  opponentRequests: 'opponent-requests',
  opponentRequest: (matchId: string) => `opponent-request-${matchId}`,
  challenges: 'challenges',
  challenge: (challengeId: string) => `challenge-${challengeId}`,
  teamInvitations: 'team-invitations',
  teamInvitation: (teamId: string) => `team-invitation-${teamId}`,
  /** "Notifications" in "Réglages" (#405). */
  notifications: 'notifications',
  friendRequests: 'friend-requests',
  friendRequest: (playerId: string) => `friend-request-${playerId}`,
} as const;

/** A page and its params, `focus` included: what `router.push` takes, and what a URL says. */
export type Target = { pathname: string; params?: Record<string, string> };

const at = (pathname: string, params: Record<string, string | undefined> = {}): Target => {
  const set = Object.entries(params).filter((entry): entry is [string, string] => !!entry[1]);
  return set.length > 0 ? { pathname, params: Object.fromEntries(set) } : { pathname };
};

export const targets = {
  match: (matchId: string, focus?: string) => at('/match', { id: matchId, focus }),
  /** "Noter": that match's rating straight away, or the list of matches to rate. */
  rate: (matchId?: string) => at('/rate', { match: matchId }),
  card: () => at('/card'),
  badges: () => at('/card', { section: 'badges' }),
  /** The editor opens on the category of the newest reward by itself. */
  rewards: () => at('/card-look'),
  matches: (focus?: string) => at('/matches', { focus }),
  teams: (focus?: string) => at('/teams', { focus }),
  friends: (focus?: string) => at('/friends', { focus }),
};

/** The target as a URL, its params in their order: `/match?id=…&focus=score`. */
export function targetUrl({ pathname, params }: Target): string {
  const query = new URLSearchParams(params).toString();
  return query ? `${pathname}?${query}` : pathname;
}
