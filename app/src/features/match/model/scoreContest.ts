/**
 * #297, without React: on a match against a team of the app, that team can contest the score with
 * the real one; the creator and the team then answer in turn until they agree.
 */

export type Goals = { a: number; b: number };

const same = (one: Goals, other: Goals) => one.a === other.a && one.b === other.b;

/** The score to send, or why it can't be sent: not whole yet, or the one to disagree with. */
export function proposalProblem(
  draft: { a: number | null; b: number | null },
  refused: Goals,
  contesting: boolean,
): string | null {
  if (draft.a === null || draft.b === null) return 'Indique les buts des deux équipes.';
  if (!same({ a: draft.a, b: draft.b }, refused)) return null;
  return contesting
    ? 'Change le score : c’est celui qui est enregistré.'
    : 'Change le score : c’est celui qu’on te propose.';
}

/** "4 – 3", the player's side first like everywhere else. */
export function goalsText(goals: Goals, mine: 'A' | 'B'): string {
  return mine === 'A' ? `${goals.a} – ${goals.b}` : `${goals.b} – ${goals.a}`;
}
