/**
 * #349: what "Mes matchs" waits for from me, by match: the score my team must answer ("Score
 * correct" or contest it), and the stats of a side I manage, once the score is in.
 */
export type FollowUps = {
  /** Matches whose score my team must answer. */
  scoresToConfirm: number;
  /** Matches where a side I manage has the score but no stats yet. */
  statsToEnter: number;
  /** #350: players of the sides I manage whose declared stats wait for my answer. */
  declarationsToAnswer: number;
};

export function followUps(
  matches: readonly {
    canConfirmScore?: boolean;
    statsToEnter?: readonly string[];
    declarationsToAnswer?: number;
  }[],
): FollowUps {
  return {
    scoresToConfirm: matches.filter((match) => match.canConfirmScore === true).length,
    statsToEnter: matches.filter((match) => (match.statsToEnter?.length ?? 0) > 0).length,
    declarationsToAnswer: matches.reduce(
      (sum, match) => sum + (match.declarationsToAnswer ?? 0),
      0,
    ),
  };
}
