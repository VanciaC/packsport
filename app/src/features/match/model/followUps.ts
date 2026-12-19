/**
 * #349: what "Mes matchs" waits for from me, by match: the score my team must answer ("Score
 * correct" or contest it), and the stats of a side I manage, once the score is in. #373: my own
 * stats, asked by my side's manager, and the corrections of them.
 */
export type FollowUps = {
  /** Matches whose score my team must answer. */
  scoresToConfirm: number;
  /** Matches where a side I manage has the score but no stats yet. */
  statsToEnter: number;
  /** #350: players of the sides I manage whose declared stats wait for my answer. */
  declarationsToAnswer: number;
  /** #373: the matches whose manager asked me for my stats, which I have not given yet. */
  statsAsked: string[];
  /** #373: the matches where my declared stats were corrected, which I have not seen. */
  statsCorrected: string[];
  /** The matches someone else put me in (a friend recording it, my team), not opened since. */
  added: string[];
};

export function followUps(
  matches: readonly {
    canConfirmScore?: boolean;
    id?: string;
    statsToEnter?: readonly string[];
    declarationsToAnswer?: number;
    statsAsked?: boolean;
    statsCorrected?: boolean;
    addedToSee?: boolean;
  }[],
): FollowUps {
  return {
    scoresToConfirm: matches.filter((match) => match.canConfirmScore === true).length,
    statsToEnter: matches.filter((match) => (match.statsToEnter?.length ?? 0) > 0).length,
    declarationsToAnswer: matches.reduce(
      (sum, match) => sum + (match.declarationsToAnswer ?? 0),
      0,
    ),
    statsAsked: matches.flatMap((match) => (match.statsAsked && match.id ? [match.id] : [])),
    statsCorrected: matches.flatMap((match) =>
      match.statsCorrected && match.id ? [match.id] : [],
    ),
    added: matches.flatMap((match) => (match.addedToSee && match.id ? [match.id] : [])),
  };
}
