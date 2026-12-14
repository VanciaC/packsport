import { createContext, useContext } from 'react';
import { View } from 'react-native';

import type { Colors } from '@/shared/theme';

import { DEFAULT_SKIN, type CardSkin } from '../model/cardSkin';

/** The skin of the card being drawn (#304): both faces and the ceremony's back read it. */
export const CardSkinContext = createContext<CardSkin>(DEFAULT_SKIN);

export function useCardSkin(): CardSkin {
  return useContext(CardSkinContext);
}

/**
 * Everything a card face shares with the others (#304), whatever the skin: its frame classes,
 * its corners and the shadow under it. The face of "Mon Pack" and the back of the new-card
 * ceremony are drawn from it, so they are the same card.
 */
export function cardFrame(skin: CardSkin, colors: Colors) {
  return {
    className: `rounded-3xl ${skin.frame.className}`,
    style: {
      borderRadius: skin.frame.radius,
      shadowColor: colors['on-highlight'],
      shadowOpacity: 0.45,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 12 },
      elevation: 10,
    },
  };
}

/** The fine frame printed inside the edge, like on a trading card. */
export function InnerFrame({ skin }: { skin: CardSkin }) {
  return (
    <View
      pointerEvents="none"
      className={`absolute inset-2 ${skin.frame.inner}`}
      style={{ borderRadius: skin.frame.radius - 8 }}
    />
  );
}
