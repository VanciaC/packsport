/**
 * The sheet of a played match (#156): the score, then each player's stats (US-15, US-17),
 * without React. The rules are the API's (FootballRules), checked first in the player's words.
 */

export type Side = 'A' | 'B';

/** A score being typed: goals of each side, null while empty. */
export type ScoreDraft = { a: number | null; b: number | null };

/**
 * The stats of one player, by code ("GOALS", "ASSISTS"). #373: every stat is optional, and null
 * ("–") says nobody knows it, which counts as zero. A line is filled once one of its stats is set,
 * or `filled` says so: "Je sais plus" fills it with nulls only.
 */
export type StatLine = {
  playerId: string;
  side: Side;
  stats: Record<string, number | null>;
  filled?: boolean;
};

/** #373: the player's line holds an answer, a number or "Je sais plus". */
export function isFilled(line: StatLine): boolean {
  return line.filled === true || Object.values(line.stats).some((value) => value !== null);
}

export const GOALS = 'GOALS';
export const ASSISTS = 'ASSISTS';

/** French names of the stats, by code; an unknown code keeps the API's name. */
export function statLabel(code: string, apiName?: string): string {
  return { GOALS: 'Buts', ASSISTS: 'Passes déc.' }[code] ?? apiName ?? code;
}

/** A stat's name short enough for a player's counter on a phone (#294): "P. déc.". */
export function statShortLabel(code: string, apiName?: string): string {
  return code === ASSISTS ? 'P. déc.' : statLabel(code, apiName);
}

/** The icon of a stat, for its counter and its gauge (#294); null for a stat without one. */
export function statIcon(code: string): 'ball' | 'boot' | null {
  return ({ GOALS: 'ball', ASSISTS: 'boot' }[code] as 'ball' | 'boot' | null) ?? null;
}

/**
 * How much of the side's goals its players' stats already account for (#294): goals given to
 * players, and assists, each out of the goals the side scored.
 */
export function statBudget(
  lines: readonly StatLine[],
  side: Side,
  scored: number,
): { code: string; used: number; total: number }[] {
  return [
    { code: GOALS, used: sideGoals(lines, side), total: scored },
    { code: ASSISTS, used: sideAssists(lines, side), total: scored },
  ];
}

/** Why the score can't be saved, or null. */
export function scoreProblem(score: ScoreDraft): string | null {
  if (score.a === null || score.b === null) return 'Indique les buts des deux équipes.';
  return null;
}

/** Goals of a side's players, as typed. */
export function sideGoals(lines: readonly StatLine[], side: Side): number {
  return lines
    .filter((line) => line.side === side)
    .reduce((sum, line) => sum + (line.stats[GOALS] ?? 0), 0);
}

/** Assists of a side's players, as typed. */
export function sideAssists(lines: readonly StatLine[], side: Side): number {
  return lines
    .filter((line) => line.side === side)
    .reduce((sum, line) => sum + (line.stats[ASSISTS] ?? 0), 0);
}

/**
 * The most a player can enter for a stat (FootballRules), so the + stops there:
 * - the side's goals, and its assists, stay within its score (a goal has at most one assist);
 * - the player's goals and assists together too, as nobody assists their own goal: with 7
 *   goals scored, 4 goals leave room for 3 assists.
 */
export function statMax(
  code: string,
  lines: readonly StatLine[],
  playerId: string,
  scored: number,
): number {
  if (code !== GOALS && code !== ASSISTS) return 99;
  const line = lines.find((candidate) => candidate.playerId === playerId);
  if (!line) return scored;
  const other = code === GOALS ? ASSISTS : GOALS;
  const teammates = lines
    .filter((candidate) => candidate.side === line.side && candidate.playerId !== playerId)
    .reduce((sum, candidate) => sum + (candidate.stats[code] ?? 0), 0);
  return Math.max(0, Math.min(scored - teammates, scored - (line.stats[other] ?? 0)));
}

/**
 * Why the stats of a side can't be saved, or null: the score first, and no more goals than the
 * side scored. Players can be left empty: the stats of everyone are not always known, and only
 * the players filled in are sent. #373: goals and assists are both optional.
 */
export function statsProblem(
  lines: readonly StatLine[],
  side: Side,
  score: { a: number; b: number } | null,
): string | null {
  if (!score) return 'Enregistre d’abord le score : les stats viennent après.';
  const filled = lines.filter((line) => line.side === side && isFilled(line));
  const scored = side === 'A' ? score.a : score.b;
  const goals = sideGoals(lines, side);
  if (goals > scored) {
    return `${goals} buts pour tes joueurs, mais l’équipe n’en a marqué que ${scored}.`;
  }
  const assists = sideAssists(lines, side);
  if (assists > scored) {
    return `${assists} passes décisives pour tes joueurs, mais l’équipe n’a marqué que ${scored} buts.`;
  }
  if (filled.some((line) => (line.stats[GOALS] ?? 0) + (line.stats[ASSISTS] ?? 0) > scored)) {
    return `Un joueur a plus de buts et de passes que les ${scored} buts de l’équipe : on ne fait pas la passe de son propre but.`;
  }
  return null;
}

/**
 * The stats to send for a side: the filled lines that changed since `saved`. #373: a stat left
 * at "–" is sent as null, unknown; a missing stat and an unknown one are the same.
 */
export function changedStats(
  lines: readonly StatLine[],
  saved: Readonly<Record<string, Record<string, number | null>>>,
  side: Side,
): { playerId: string; stats: Record<string, number | null> }[] {
  return lines
    .filter((line) => line.side === side && isFilled(line))
    .filter((line) => {
      const before = saved[line.playerId];
      if (!before) return true;
      const keys = new Set([...Object.keys(before), ...Object.keys(line.stats)]);
      return [...keys].some((key) => (before[key] ?? null) !== (line.stats[key] ?? null));
    })
    .map((line) => ({ playerId: line.playerId, stats: { ...line.stats } }));
}
