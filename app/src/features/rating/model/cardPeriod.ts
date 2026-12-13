/**
 * The periods of the card (RG-18), as the API names them, with their French labels. The API
 * keeps the matches played since the start of the period (a season starts on 1 September in
 * football), or only the latest match played for "Dernier match".
 */
export type CardPeriod = 'ALL_TIME' | 'SEASON' | 'LAST_30_DAYS' | 'LAST_MATCH' | 'MATCH';

/** The periods the card history lists matches over (US-18): the others show one match. */
export type HistoryPeriod = 'ALL_TIME' | 'SEASON' | 'LAST_30_DAYS';

/** One match on the card: "Dernier match", or a match opened from the history (US-18). */
export function isOneMatch(period: CardPeriod): period is 'LAST_MATCH' | 'MATCH' {
  return period === 'LAST_MATCH' || period === 'MATCH';
}

export const DEFAULT_PERIOD: CardPeriod = 'ALL_TIME';

/** Short labels: the four fit side by side on a phone. */
export const HISTORY_PERIODS: readonly { value: HistoryPeriod; label: string }[] = [
  { value: 'ALL_TIME', label: 'Tout' },
  { value: 'SEASON', label: 'Saison' },
  { value: 'LAST_30_DAYS', label: '30 jours' },
];

export const CARD_PERIODS: readonly { value: CardPeriod; label: string }[] = [
  ...HISTORY_PERIODS,
  { value: 'LAST_MATCH', label: 'Dernier match' },
];

const SHORT_DATE = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Paris',
});

/** A day as the card writes it, in Paris time: "23 nov.". */
export function shortDate(iso: string): string {
  return SHORT_DATE.format(new Date(iso));
}

/**
 * What the card is built from: "Calculée sur 3 matchs notés cette saison", or for the last
 * match "Ton dernier match noté, le 23 nov.". `periodStart` is the match's date there.
 */
export function cardBasis(
  matches: number,
  period: CardPeriod,
  periodStart?: string | null,
): string {
  if (isOneMatch(period)) {
    if (matches === 0 || !periodStart) return 'Aucun match noté pour l’instant';
    const day = SHORT_DATE.format(new Date(periodStart));
    return period === 'MATCH' ? `Ton match du ${day}` : `Ton dernier match noté, le ${day}`;
  }
  const counted = matches > 1 ? `${matches} matchs notés` : `${matches} match noté`;
  const when = {
    ALL_TIME: '',
    SEASON: ' cette saison',
    LAST_30_DAYS: ' ces 30 derniers jours',
  }[period];
  return `Calculée sur ${counted}${when}`;
}

const FULL_DATE = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Europe/Paris',
});

/** The dates a period covers, shown under the period selector (#140). */
export type PeriodRange = { from: string; to: string } | { on: string };

/**
 * "1 sept. 2026 → 31 août 2027" for the season (it runs from the 1st of September to the 31st
 * of August, RG-18), "2 nov. 2026 → 1 déc. 2026" for the last 30 days, "23 nov. 2026" for the
 * last match; null for all time, or when the API gave no start (no rated match yet).
 * `periodStart` is the API's: the first instant counted, midnight in Paris for a season.
 */
export function periodRange(
  period: CardPeriod,
  periodStart: string | null | undefined,
  now: Date = new Date(),
): PeriodRange | null {
  if (period === 'ALL_TIME' || !periodStart) return null;
  const start = new Date(periodStart);
  if (isOneMatch(period)) return { on: FULL_DATE.format(start) };
  if (period === 'LAST_30_DAYS')
    return { from: FULL_DATE.format(start), to: FULL_DATE.format(now) };
  // The season ends just before the next one starts, a year later.
  const nextSeason = new Date(start);
  nextSeason.setUTCFullYear(nextSeason.getUTCFullYear() + 1);
  return {
    from: FULL_DATE.format(start),
    to: FULL_DATE.format(new Date(nextSeason.getTime() - 1)),
  };
}

/**
 * RG-17, under a branch's details: "+0.4 en 30 jours", against the 30 days before for "30 jours",
 * or the previous match for one match; otherwise why there is none (the value is new or hidden).
 */
export function evolutionText(change: number | null, period: CardPeriod): string {
  if (isOneMatch(period)) {
    return change === null
      ? 'Pas de match d’avant à comparer'
      : `${signed(change)} par rapport au match d’avant`;
  }
  if (period === 'LAST_30_DAYS') {
    return change === null
      ? 'Pas assez de notes les 30 jours d’avant'
      : `${signed(change)} par rapport aux 30 jours d’avant`;
  }
  return change === null ? 'Pas encore d’évolution sur 30 jours' : `${signed(change)} en 30 jours`;
}

/** "+1.4", "−0.5", "0.0": the sign is always written, with a real minus sign. */
export function signed(value: number): string {
  const text = Math.abs(value).toFixed(1);
  if (Number(text) === 0) return '0.0';
  return value > 0 ? `+${text}` : `−${text}`;
}
