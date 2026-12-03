/**
 * The rules of the "Noter" screen (#128), without React so they can be unit tested: the
 * sliders' scale, their starting values, the verdict shown next to a value, and the order in
 * which teammates come up.
 */

/** The rating scale (RG-06): 1 to 10 by half points, like the API checks. */
export const RATING_MIN = 1;
export const RATING_MAX = 10;
export const RATING_STEP = 0.5;

/** Where a slider starts when the teammate is not rated yet (mock-up). */
export const START_VALUE = 6;
/** Fair play starts higher: most players play fair, the slider goes down for those who don't. */
export const FAIR_PLAY_START_VALUE = 7;

export type RatingCategory = { code: string; inRadar: boolean };

/** Values by category code, as the API takes them. */
export type Scores = Record<string, number>;

/**
 * The values the sliders start from: what the player already gave this teammate (a change
 * while the window is open), else the default of each category. A given value the scale does
 * not allow is brought back onto it, so a slider never sits between two steps.
 */
export function startingScores(
  categories: readonly RatingCategory[],
  given?: Readonly<Record<string, number>> | null,
): Scores {
  const scores: Scores = {};
  for (const category of categories) {
    const previous = given?.[category.code];
    scores[category.code] =
      previous === undefined
        ? category.inRadar
          ? START_VALUE
          : FAIR_PLAY_START_VALUE
        : snapToScale(previous);
  }
  return scores;
}

/** The nearest allowed value: clamped to 1..10, rounded to the half point. */
export function snapToScale(value: number): number {
  const clamped = Math.min(RATING_MAX, Math.max(RATING_MIN, value));
  return Math.round(clamped / RATING_STEP) * RATING_STEP;
}

/** A word next to the value, so a number reads as an opinion ("7.5 · Solide"). */
export function verdict(value: number): string {
  if (value < 3.5) return 'À la peine';
  if (value < 5) return 'En dessous';
  if (value < 6.5) return 'Correct';
  if (value < 8) return 'Solide';
  if (value < 9) return 'Très bon';
  return 'Énorme';
}

/** Mean of the radar categories, shown under the mini radar; fair play is not part of it. */
export function radarAverage(categories: readonly RatingCategory[], scores: Scores): number {
  const values = categories.filter((c) => c.inRadar).map((c) => scores[c.code] ?? START_VALUE);
  if (values.length === 0) return 0;
  return Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10;
}

/**
 * Where each player of the squad stands in this session: rated (now or before), skipped, not
 * yet (a teammate), or optional (an opponent not rated, US-22: never waited for).
 */
export type TeammateStatus = 'rated' | 'skipped' | 'todo' | 'optional';

/**
 * Where a player stands when the screen opens, from what the API remembers: rated, skipped
 * ("Pas assez vu", US-21), or still to do; an opponent is never to do, only optional (US-22).
 */
export function initialStatus(
  player: { given?: unknown; skipped?: boolean },
  opponent = false,
): TeammateStatus {
  if (player.given != null) return 'rated';
  if (player.skipped) return 'skipped';
  return opponent ? 'optional' : 'todo';
}

/**
 * The teammate to show after `current`: the next one still to do, looking forward then
 * wrapping around; null once nobody is left, which ends the flow.
 */
export function nextToRate(statuses: readonly TeammateStatus[], current: number): number | null {
  const count = statuses.length;
  for (let step = 1; step <= count; step++) {
    const index = (current + step) % count;
    if (statuses[index] === 'todo') return index;
  }
  return null;
}

/**
 * The teammate to show once one is saved or skipped (#45): the next one still to do, else the
 * next one in the squad (going through the ratings again); null at the end of the squad, where
 * the player stays. Saving never leaves the form: finishing is a button of its own.
 */
export function afterSave(statuses: readonly TeammateStatus[], current: number): number | null {
  const todo = nextToRate(statuses, current);
  if (todo !== null) return todo;
  return current + 1 < statuses.length ? current + 1 : null;
}

/** Where the flow starts: the first teammate not rated yet, else the first one (to change it). */
export function firstToRate(statuses: readonly TeammateStatus[]): number {
  const index = statuses.indexOf('todo');
  return index === -1 ? 0 : index;
}

/** "Notes fermées dans 22 h", or in minutes during the last hour. */
export function closesIn(closesAt: string, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((Date.parse(closesAt) - now.getTime()) / 60_000));
  if (minutes < 60) return `Notes fermées dans ${minutes} min`;
  return `Notes fermées dans ${Math.floor(minutes / 60)} h`;
}

/** "5 – 3", the player's side first; several periods (sets) are joined: "21 – 18 · 19 – 21". */
export function scoreLine(periods: readonly { mine?: number; other?: number }[]): string {
  return periods.map((period) => `${period.mine ?? 0} – ${period.other ?? 0}`).join(' · ');
}

/** A side's free name, or the default the app gives it (the API sends null for the default). */
export function teamName(name: string | null | undefined, mine: boolean): string {
  const free = name?.trim();
  if (free) return free;
  return mine ? 'Ton équipe' : 'Adversaires';
}

export type Outcome = 'win' | 'draw' | 'loss';

/**
 * The result for the player's side (#45), to colour the score: with one period, the goals;
 * with several (sets), the periods won. Null without a score.
 */
export function matchOutcome(
  periods: readonly { mine?: number; other?: number }[],
): Outcome | null {
  if (periods.length === 0) return null;
  const balance =
    periods.length === 1
      ? (periods[0]!.mine ?? 0) - (periods[0]!.other ?? 0)
      : periods.reduce(
          (sum, period) => sum + Math.sign((period.mine ?? 0) - (period.other ?? 0)),
          0,
        );
  return balance > 0 ? 'win' : balance < 0 ? 'loss' : 'draw';
}

const PLAYED_ON = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** "jeu. 20 nov.": the day of the match, in the player's time zone. */
export function playedOn(playedAt: string | null | undefined): string {
  return playedAt ? PLAYED_ON.format(new Date(playedAt)) : '';
}

/**
 * The buttons of a rating sheet (#245): a rating already validated is locked, with "Modifier"
 * instead of "Valider"; once unlocked, "Valider" waits for a slider (or the signature) to move,
 * since sending the same values again would change nothing. A first rating can be validated as
 * it is.
 */
export function sheetState(
  validated: boolean,
  editing: boolean,
  changed: boolean,
): { locked: boolean; canValidate: boolean } {
  const locked = validated && !editing;
  return { locked, canValidate: !locked && (!validated || changed) };
}
