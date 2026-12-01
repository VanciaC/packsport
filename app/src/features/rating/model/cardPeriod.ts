/**
 * The periods of the card (RG-18), as the API names them, with their French labels. The API
 * keeps the matches played since the start of the period (a season starts on 1 September in
 * football), or only the latest match played for "Dernier match".
 */
export type CardPeriod = 'ALL_TIME' | 'SEASON' | 'LAST_30_DAYS' | 'LAST_MATCH';

export const DEFAULT_PERIOD: CardPeriod = 'ALL_TIME';

/** Short labels: the four fit side by side on a phone. */
export const CARD_PERIODS: readonly { value: CardPeriod; label: string }[] = [
  { value: 'ALL_TIME', label: 'Tout' },
  { value: 'SEASON', label: 'Saison' },
  { value: 'LAST_30_DAYS', label: '30 jours' },
  { value: 'LAST_MATCH', label: 'Dernier match' },
];

const SHORT_DATE = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'Europe/Paris',
});

/**
 * What the card is built from: "Calculée sur 3 matchs notés cette saison", or for the last
 * match "Ton dernier match noté, le 23 nov.". `periodStart` is the match's date there.
 */
export function cardBasis(
  matches: number,
  period: CardPeriod,
  periodStart?: string | null,
): string {
  if (period === 'LAST_MATCH') {
    if (matches === 0 || !periodStart) return 'Aucun match noté pour l’instant';
    return `Ton dernier match noté, le ${SHORT_DATE.format(new Date(periodStart))}`;
  }
  const counted = matches > 1 ? `${matches} matchs notés` : `${matches} match noté`;
  const when = {
    ALL_TIME: '',
    SEASON: ' cette saison',
    LAST_30_DAYS: ' ces 30 derniers jours',
  }[period];
  return `Calculée sur ${counted}${when}`;
}

/**
 * RG-17, under a branch's details: "+0.4 en 30 jours", or against the previous match for
 * "Dernier match"; otherwise why there is none (the value is new or hidden).
 */
export function evolutionText(change: number | null, period: CardPeriod): string {
  if (period === 'LAST_MATCH') {
    return change === null
      ? 'Pas de match d’avant à comparer'
      : `${signed(change)} par rapport au match d’avant`;
  }
  return change === null ? 'Pas encore d’évolution sur 30 jours' : `${signed(change)} en 30 jours`;
}

/** "+1.4", "−0.5", "0.0": the sign is always written, with a real minus sign. */
export function signed(value: number): string {
  const text = Math.abs(value).toFixed(1);
  if (Number(text) === 0) return '0.0';
  return value > 0 ? `+${text}` : `−${text}`;
}
