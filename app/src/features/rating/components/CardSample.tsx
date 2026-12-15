import { View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { cardSkin, type CardLook } from '../model/cardSkin';
import { CardBackground } from './CardBackground';
import { cardFrame, InnerFrame } from './CardFrame';

/**
 * A card in miniature wearing a look (#300), to choose one: its frame, its background and its
 * accent colour on the rating's block and the best line. Nothing to read: what is beside it says
 * what it is.
 */
export function CardSample({ look }: { look: CardLook }) {
  const { colors } = useTheme();
  const skin = cardSkin(look);
  const frame = cardFrame(skin, colors);
  const accent = colors[skin.accent.block];
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={`h-[124px] w-[88px] gap-2 p-3.5 ${frame.className}`}
      style={[frame.style, { borderRadius: skin.frame.radius / 1.8 }]}
    >
      {/* Printed stronger than on the card: nothing is written on it, and it has to be seen. */}
      <CardBackground
        look={{ ...skin.background, opacity: skin.background.opacity * 3 }}
        radius={skin.frame.radius / 1.8 - 3}
      />
      <InnerFrame
        mini
        skin={{ ...skin, frame: { ...skin.frame, radius: skin.frame.radius / 1.8 } }}
      />
      <View
        className="h-6 w-6 rounded"
        style={{ backgroundColor: accent, transform: [{ skewX: '-8deg' }] }}
      />
      <View className="h-7 w-7 self-center rounded-full border-2 border-line bg-raised" />
      <View className="mt-auto gap-1.5">
        <View className="h-1.5 w-8 rounded-full" style={{ backgroundColor: accent }} />
        <View className="h-1.5 w-12 rounded-full bg-line" />
      </View>
    </View>
  );
}
