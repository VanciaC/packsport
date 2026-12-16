import { useTheme } from '@/shared/theme';
import { frameColour } from '@/shared/theme/cardArt';

import { useMiniCards } from './useMiniCards';

/**
 * The colour of each player's frame (#331), to ring their photo in a list: undefined until it is
 * known, and for a guest.
 */
export function useFrameColours(playerIds: readonly string[], sportCode: string) {
  const { scheme } = useTheme();
  const cards = useMiniCards(playerIds, sportCode).data;
  return (playerId: string | undefined): string | undefined => {
    const card = playerId ? cards?.[playerId] : undefined;
    return card && frameColour(card.look?.frame, scheme);
  };
}
