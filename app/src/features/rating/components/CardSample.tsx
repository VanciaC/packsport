import { View } from 'react-native';

import { useTheme } from '@/shared/theme';
import type { CrestBadge } from '@/shared/theme/cardArt';

import { cardSkin, type CardLook } from '../model/cardSkin';
import { CardBackground } from './CardBackground';
import { cardFrame, InnerFrame } from './CardFrame';

export type CardSampleProps = {
  look: CardLook;
  /** The badge its title comes from: it gives the crest. */
  badge?: CrestBadge | null;
  /** What it shows of the player. */
  face: { name: string; value: string; title: string | null; photoUri: string | null };
  /** In a list (#331): the photo and the rating fill it, the name is beside it. */
  mini?: boolean;
  /** The whole card, or its overall rating up close. */
  part?: 'card' | 'rating';
  /** Its room on the page, in px. */
  width: number;
  height: number;
  /** Not unlocked yet. */
  dimmed?: boolean;
};

/**
 * A card in miniature wearing a look (#300), to choose one: its frame, its background and its
 * accent colour on the rating's block and the best line. Nothing to read: what is beside it says
 * what it is. On a phone, for now: the web paints the player's own card (CardSample.web.tsx).
 */
export function CardSample({ look, width, height, dimmed = false }: CardSampleProps) {
  const { colors } = useTheme();
  const skin = cardSkin(look);
  const frame = cardFrame(skin, colors);
  const accent = colors[skin.accent.block];
  return (
    <View
      className="items-center justify-center"
      style={{ width, height, opacity: dimmed ? 0.45 : 1 }}
    >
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
    </View>
  );
}
