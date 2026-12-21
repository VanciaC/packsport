/**
 * #373: the match sheet player by player, without React. Each player of a side is filled with
 * what is known, marked "Je sais plus", or asked for their own stats; their answer is then
 * validated or corrected by the manager of the side.
 */
import { ASSISTS, GOALS, type StatLine } from './matchSheet';

type Stats = Readonly<Record<string, number | null>>;

/**
 * Where one player stands on the sheet:
 * - empty: nothing yet;
 * - asked: asked for their stats, no answer yet;
 * - declared: they answered, the manager validates or corrects;
 * - filled: stats entered;
 * - unknown: "Je sais plus" for every stat, which blocks nothing.
 */
export type RowState = 'empty' | 'asked' | 'declared' | 'filled' | 'unknown';

export function rowState(player: { saved?: Stats; declared?: Stats; asked: boolean }): RowState {
  if (player.declared) return 'declared';
  if (player.saved) {
    return Object.values(player.saved).every((value) => value === null) ? 'unknown' : 'filled';
  }
  return player.asked ? 'asked' : 'empty';
}

/** The line under a player's name, in the manager's words; null when the empty counters say it. */
export function rowStatus(
  state: RowState,
  player: { name: string; guest: boolean; enteredByMe: boolean },
): string | null {
  switch (state) {
    case 'empty':
      return player.guest ? 'Invité, sans l’app : remplis pour lui' : null;
    case 'asked':
      return 'Demande envoyée, en attente…';
    case 'declared':
      return `${player.name} a répondu`;
    case 'filled':
      return player.enteredByMe ? 'Rempli par toi' : 'Rempli';
    case 'unknown':
      return 'Je sais plus · ça ne bloque rien';
  }
}

/**
 * A player the manager can ask for their stats: they have the app (not a guest, nor a deleted
 * account), are not the manager, and nothing is known or asked yet.
 */
export function canAsk(
  state: RowState,
  player: { id: string; guest: boolean; deleted?: boolean },
  me: string | undefined,
): boolean {
  return state === 'empty' && !player.guest && player.deleted !== true && player.id !== me;
}

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/**
 * What a player's answer leaves of their side's goals: it is over when it gives more goals, or
 * more assists, than are left once their teammates' are counted. `fitted` is the answer cut down
 * to what is left, for "Corriger"; an unknown stat stays unknown.
 */
export function declarationFit(
  declared: Stats,
  lines: readonly StatLine[],
  playerId: string,
  side: StatLine['side'],
  scored: number,
): { over: boolean; overText: string | null; fitted: Record<string, number | null> } {
  const left = (code: string) =>
    scored -
    lines
      .filter((line) => line.side === side && line.playerId !== playerId)
      .reduce((sum, line) => sum + (line.stats[code] ?? 0), 0);
  const goalsLeft = Math.max(0, left(GOALS));
  const assistsLeft = Math.max(0, left(ASSISTS));
  const goals = declared[GOALS] ?? null;
  const assists = declared[ASSISTS] ?? null;
  const overGoals = (goals ?? 0) > goalsLeft;
  const overAssists = (assists ?? 0) > assistsLeft;
  const fittedGoals = goals === null ? null : Math.min(goals, goalsLeft);
  // A goal has at most one assist, never by its scorer: goals + assists stay within the score.
  const fittedAssists =
    assists === null ? null : Math.min(assists, assistsLeft, scored - (fittedGoals ?? 0));
  return {
    over: overGoals || overAssists,
    overText: overGoals
      ? `Ça dépasse : il ne reste que ${plural(goalsLeft, 'but', 'buts')} à donner. Corrige-le.`
      : overAssists
        ? `Ça dépasse : il ne reste que ${plural(assistsLeft, 'passe', 'passes')} à donner. Corrige-le.`
        : null,
    fitted: { ...declared, [GOALS]: fittedGoals, [ASSISTS]: fittedAssists },
  };
}

/**
 * An answer being given on "T'en as mis combien ?": a number, 'unknown' for "Je sais plus", or
 * null while untouched.
 */
export type Answer = number | 'unknown' | null;

/**
 * The most the player can give for one stat: their side's score less the other stat, as a goal
 * has at most one assist, never by its scorer. So the + stops there, up to 30 goals.
 */
export function answerMax(scored: number, other: Answer): number {
  return Math.max(0, scored - (typeof other === 'number' ? other : 0));
}

/** The answer as sent to the API: untouched stats left out, "Je sais plus" as null. */
export function answerStats(
  answers: Readonly<Record<string, Answer>>,
): Record<string, number | null> {
  return Object.fromEntries(
    Object.entries(answers).flatMap(([code, value]) =>
      value === null ? [] : [[code, value === 'unknown' ? null : value]],
    ),
  );
}

/** The send button: what goes, "Dire que je sais plus", or what is still to choose. */
export function answerLabel(answers: Readonly<Record<string, Answer>>, to: string): string {
  const goals = answers[GOALS] ?? null;
  const assists = answers[ASSISTS] ?? null;
  if (goals === null && assists === null) return 'Choisis ou dis « Je sais plus »';
  if (goals === 'unknown' && assists === 'unknown') return `Dire à ${to} que je sais plus`;
  const say = (value: Answer, one: string, many: string, unknown: string) =>
    value === null ? null : value === 'unknown' ? unknown : plural(value, one, many);
  const parts = [
    say(goals, 'but', 'buts', 'buts : ?'),
    say(assists, 'passe', 'passes', 'passes : ?'),
  ].filter((part): part is string => part !== null);
  return `Envoyer à ${to} · ${parts.join(' · ')}`;
}
