import { createContext, useContext } from 'react';
import { View } from 'react-native';

import { useTheme, type Colors } from '@/shared/theme';
import { cardArt, cardInk, type CardInk } from '@/shared/theme/cardArt';

import type { CardSkin } from '../model/cardSkin';

/** The colours written on the card being drawn (#317), from its palette: both faces read them. */
export const CardInkContext = createContext<CardInk>(cardInk(cardArt()));

/** The card's accent colours (#300), ready for the styles: class names cannot follow a choice. */
export function useAccent(): CardInk {
  return useContext(CardInkContext);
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
      // From gold, the frame glows in its metal's colour.
      shadowColor: colors[skin.frame.glow ?? 'on-highlight'],
      shadowOpacity: 0.45,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: skin.frame.glow ? 4 : 12 },
      elevation: 10,
    },
  };
}

/** The fine frame printed inside the edge, like on a trading card, with a gem in each corner.
 * `mini`: on the small sample of a card. */
export function InnerFrame({ skin, mini = false }: { skin: CardSkin; mini?: boolean }) {
  const { colors } = useTheme();
  const { inner, radius, gems } = skin.frame;
  return (
    <View
      pointerEvents="none"
      className={`absolute ${mini ? 'inset-1' : 'inset-2'} ${inner}`}
      style={{ borderRadius: Math.max(4, radius - 8) }}
    >
      {gems
        ? CORNERS.map((corner, index) => (
            <View
              key={index}
              style={{
                position: 'absolute',
                width: mini ? 7 : 12,
                height: mini ? 7 : 12,
                backgroundColor: colors[gems],
                transform: [{ rotate: '45deg' }],
                ...corner,
              }}
            />
          ))
        : null}
    </View>
  );
}

const CORNERS = [
  { top: -3, left: -3 },
  { top: -3, right: -3 },
  { bottom: -3, left: -3 },
  { bottom: -3, right: -3 },
];
