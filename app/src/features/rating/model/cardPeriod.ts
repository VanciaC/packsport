/**
 * The periods of the card (RG-18), as the API names them, with their French labels. The API
 * keeps the matches played since the start of the period; a season starts on 1 September in
 * football.
 */
export type CardPeriod = 'ALL_TIME' | 'SEASON' | 'LAST_30_DAYS';

export const DEFAULT_PERIOD: CardPeriod = 'ALL_TIME';

export const CARD_PERIODS: readonly { value: CardPeriod; label: string }[] = [
  { value: 'ALL_TIME', label: 'Depuis le début' },
  { value: 'SEASON', label: 'Saison' },
  { value: 'LAST_30_DAYS', label: '30 jours' },
];

/** "Calculée sur 3 matchs notés cette saison": what the card is built from. */
export function cardBasis(matches: number, period: CardPeriod): string {
  const counted = matches > 1 ? `${matches} matchs notés` : `${matches} match noté`;
  const when = {
    ALL_TIME: '',
    SEASON: ' cette saison',
    LAST_30_DAYS: ' ces 30 derniers jours',
  }[period];
  return `Calculée sur ${counted}${when}`;
}
