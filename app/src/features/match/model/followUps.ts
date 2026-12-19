/**
 * #349: what "Mes matchs" waits for from me, by match: the score my team must answer ("Score
 * correct" or contest it), and the stats of a side I manage, once the score is in. #373: my own
 * stats, asked by my side's manager, and the corrections of them. #393: each match listed, so
 * "Du nouveau !" opens each one at its place.
 */

/** A match waiting for something: its id, and its date for the row that names it. */
export type MatchRef = { id: string; playedAt?: string };

export type FollowUps = {
  /** Matches whose score my team must answer. */
  scoresToConfirm: MatchRef[];
  /** Matches where a side I manage has the score but no stats yet: the first such side. */
  statsToEnter: (MatchRef & { side: 'A' | 'B' })[];
  /** #350: matches where players of the sides I manage declared stats, and how many. */
  declarationsToAnswer: (MatchRef & { count: number })[];
  /** #373: the matches whose manager asked me for my stats, which I have not given yet. */
  statsAsked: MatchRef[];
  /** #373: the matches where my declared stats were corrected, which I have not seen. */
  statsCorrected: MatchRef[];
  /** The matches someone else put me in (a friend recording it, my team), not opened since. */
  added: MatchRef[];
};

type Match = {
  canConfirmScore?: boolean;
  id?: string;
  playedAt?: string;
  statsToEnter?: readonly ('A' | 'B')[];
  declarationsToAnswer?: number;
  statsAsked?: boolean;
  statsCorrected?: boolean;
  addedToSee?: boolean;
};

export function followUps(matches: readonly Match[]): FollowUps {
  // Only matches with an id: a row must be able to open them.
  const known = matches.filter((match): match is Match & { id: string } => !!match.id);
  const ref = ({ id, playedAt }: Match & { id: string }): MatchRef =>
    playedAt ? { id, playedAt } : { id };
  const refs = (keep: (match: Match) => boolean) => known.filter(keep).map(ref);
  return {
    scoresToConfirm: refs((match) => match.canConfirmScore === true),
    statsToEnter: known.flatMap((match) =>
      match.statsToEnter?.length ? [{ ...ref(match), side: match.statsToEnter[0] }] : [],
    ),
    declarationsToAnswer: known.flatMap((match) =>
      (match.declarationsToAnswer ?? 0) > 0
        ? [{ ...ref(match), count: match.declarationsToAnswer! }]
        : [],
    ),
    statsAsked: refs((match) => match.statsAsked === true),
    statsCorrected: refs((match) => match.statsCorrected === true),
    added: refs((match) => match.addedToSee === true),
  };
}

/** How many answers "Mes matchs" waits for, as the sticker of its tab counts them. */
export function followUpCount(waiting: FollowUps): number {
  return (
    waiting.scoresToConfirm.length +
    waiting.statsToEnter.length +
    waiting.declarationsToAnswer.reduce((sum, match) => sum + match.count, 0) +
    waiting.statsAsked.length +
    waiting.statsCorrected.length +
    waiting.added.length
  );
}
