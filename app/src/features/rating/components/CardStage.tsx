import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import {
  cardBox,
  cardTop,
  type CardArt,
  type CardBox,
  type TrendMark,
} from '@/shared/theme/cardArt';

import type { CardSkin } from '../model/cardSkin';
import { CardBackground } from './CardBackground';
import { cardFrame, InnerFrame } from './CardFrame';

export type CardStageProps = {
  art: CardArt;
  skin: CardSkin;
  /** Pixels per unit of the card's world. */
  scale: number;
  /** The overall rating, as it is written. */
  value: string;
  /** Its change, on a band under it; null for none, or when the player hides it (#336). */
  trend: TrendMark | null;
  /** The position is written under the rating. */
  position: boolean;
  /** There is a title under the name: a band is laid for it. */
  titled: boolean;
  /** False keeps it still: the player's choice, or the card is turned over. */
  animated: boolean;
  children: ReactNode;
};

export type CardReverseProps = Pick<CardStageProps, 'art' | 'skin' | 'scale' | 'children'>;

/** A rectangle of the card's world, on the page. */
const placed = (box: CardBox, scale: number, [left, top, width, height]: number[]) => ({
  position: 'absolute' as const,
  left: (left - box.left) * scale,
  top: (top - box.top) * scale,
  width: width * scale,
  height: height * scale,
});

/** The plain card, whatever the outline. */
const PLAIN = [-182, -8, 364, 594];

/**
 * The card's drawing around its texts. On a phone, for now: the plain frames and prints of #300,
 * in the closest colours. The web draws the shaped frames and their auras (CardStage.web.tsx);
 * the mobile app comes after V1 and will get its own drawing.
 */
export function CardStage({ art, skin, scale, value, children }: CardStageProps) {
  const { colors } = useTheme();
  const { accent } = skin;
  const box = cardBox(art);
  const { x, y, plate } = cardTop(art.layout).rating;
  const block = [x - 50 * plate, y - 40 * plate, 100 * plate, 80 * plate];
  return (
    <View style={{ height: box.height * scale }}>
      <Card skin={skin} box={box} scale={scale} />
      {children}
      <View
        pointerEvents="none"
        className="items-center justify-center rounded-xl"
        style={{
          ...placed(box, scale, block),
          backgroundColor: colors[accent.block],
          transform: [{ skewX: '-8deg' }],
        }}
      >
        <Text
          className="font-display-bold"
          style={{ fontSize: 50 * plate * scale, color: colors[accent.onBlock] }}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

export function CardReverse({ art, skin, scale, children }: CardReverseProps) {
  const box = cardBox(art);
  return (
    <View style={{ height: box.height * scale }}>
      <Card skin={skin} box={box} scale={scale} />
      {children}
    </View>
  );
}

function Card({ skin, box, scale }: { skin: CardSkin; box: CardBox; scale: number }) {
  const { colors } = useTheme();
  const frame = cardFrame(skin, colors);
  return (
    <View
      pointerEvents="none"
      className={frame.className}
      style={[frame.style, placed(box, scale, PLAIN)]}
    >
      <CardBackground look={skin.background} radius={skin.frame.radius - 4} />
      <InnerFrame skin={skin} />
    </View>
  );
}
