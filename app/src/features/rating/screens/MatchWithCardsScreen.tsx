import { MatchScreen } from '@/features/match';

import { MiniCards } from '../components/MiniCards';

/** The page of a match with its players' cards (#331): the match feature does not know the cards. */
export function MatchWithCardsScreen() {
  return (
    <MatchScreen
      cardsOf={(players, everyone, team) => (
        <MiniCards players={players} everyone={everyone} label={`Les cartes de ${team}`} />
      )}
    />
  );
}
