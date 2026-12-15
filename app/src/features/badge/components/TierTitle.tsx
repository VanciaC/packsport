import { useEffect, useId, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { TIER_LABELS, TIERS, type BadgeTier } from '../model/badges';
import { Brushed, Facets, MythicPlate, Shine, Sparkles, usePulse } from './BadgeEffects';
import { metal, svgId } from './tierColors';

/** The slant of the plate, like the app's yellow blocks and the numbers on a jersey. */
const SLANT = '-8deg';
const UNSLANT = '8deg';

/**
 * What a level adds to its plate, bronze to legend (#307), as on the badge tiles: brushed metal,
 * a shine sweeping more and more often (the pause in ms, 0 for none), sparkles, cut facets, and
 * for the legend an aura that breathes and a colour that shifts.
 */
const EFFECTS = [
  { shine: 0, sparkles: 0 },
  { shine: 5200, sparkles: 0 },
  { shine: 3600, sparkles: 0 },
  { shine: 2600, sparkles: 2 },
  { shine: 1800, sparkles: 4 },
  { shine: 1200, sparkles: 6 },
  { shine: 1200, sparkles: 6 },
] as const;

/**
 * A badge shown as a title (#307): its name on a slanted plate of its level's metal, the text in
 * the dark ink every metal is made for. The rarer, the more it lives: a platinum title shines,
 * a diamond one is cut and sparkles, a legend glows, shifts colour and throws stars around it; a
 * feat (#316) is a night in a holographic edge.
 * `chip`: only the level's name, small, beside a title in a list. Reduced motion keeps it still.
 */
export function TierTitle({
  title,
  tier,
  size = 'card',
}: {
  title: string;
  tier: BadgeTier;
  size?: 'card' | 'chip';
}) {
  const { colors } = useTheme();
  const id = useId();
  const steel = metal(colors, tier);
  const rank = TIERS.indexOf(tier);
  const legend = tier === 'LEGEND';
  const mythic = tier === 'MYTHIC';
  // The two that glow and throw stars around them.
  const star = legend || mythic;
  const effects = EFFECTS[rank];
  const pulse = usePulse();
  const card = size === 'card';
  const plate = svgId(id, 'title');
  const text = card ? title : TIER_LABELS[tier];

  return (
    <View
      accessible
      accessibilityLabel={card ? `${title}, badge ${TIER_LABELS[tier]}` : TIER_LABELS[tier]}
      className="items-center justify-center"
      // Room around it for its stars.
      style={star && card ? { paddingHorizontal: 14, paddingVertical: 10 } : undefined}
    >
      {star ? (
        // The aura, breathing around the plate.
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: card ? 10 : 0,
            bottom: card ? 10 : 0,
            left: card ? 14 : 0,
            right: card ? 14 : 0,
            borderRadius: 8,
            opacity: pulse,
            transform: [{ skewX: SLANT }],
            boxShadow: `0 0 ${card ? 28 : 12}px ${card ? 6 : 2}px ${mythic ? colors.mythic : colors.legend}, 0 0 ${card ? 12 : 6}px ${mythic ? colors['mythic-hi'] : colors.gold}`,
          }}
        />
      ) : null}
      <View
        style={{
          transform: [{ skewX: SLANT }],
          borderRadius: card ? 8 : 5,
          overflow: 'hidden',
          borderWidth: mythic ? 0 : legend ? 2 : 1,
          borderColor: legend ? colors.gold : steel.hi,
          // From gold, a soft halo of the metal's own colour.
          boxShadow: rank >= 2 ? `0 4px ${card ? 14 : 6}px ${steel.base}66` : undefined,
        }}
      >
        {mythic ? (
          <MythicPlate edge={card ? 2.5 : 1.5} radius={card ? 8 : 5} />
        ) : (
          <Svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%">
            <Defs>
              <LinearGradient id={plate} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={steel.hi} />
                <Stop offset="0.6" stopColor={steel.base} />
                <Stop offset="1" stopColor={steel.lo} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${plate})`} />
          </Svg>
        )}
        {legend ? <Iridescence /> : null}
        {rank >= 1 && !mythic ? <Brushed color={steel.hi} /> : null}
        {rank >= 4 && !mythic ? <Facets color={steel.hi} /> : null}
        {effects.shine > 0 ? <Shine color={steel.hi} every={effects.shine} /> : null}
        {card && effects.sparkles > 0 && !star ? (
          <Sparkles color={steel.hi} count={effects.sparkles} />
        ) : null}
        <View
          style={{ transform: [{ skewX: UNSLANT }] }}
          className={card ? 'px-4 py-1' : 'px-2 py-0.5'}
        >
          <Text
            numberOfLines={1}
            className={`text-center font-display-bold uppercase ${mythic ? 'text-on-mythic' : 'text-on-highlight'} ${
              card ? 'text-xl tracking-[2px]' : 'text-[11px] tracking-wider'
            }`}
          >
            {text}
          </Text>
        </View>
      </View>
      {/* Their stars twinkle around the plate, not only on it. */}
      {star && card ? (
        <Sparkles color={mythic ? colors['mythic-hi'] : colors.gold} count={effects.sparkles} />
      ) : null}
    </View>
  );
}

/**
 * The legend's colour shifting across its plate: a second gradient, from its light to the
 * diamond's blue and the gold of the rim, fading in and out like oil on water.
 */
function Iridescence() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const id = useId();
  const [shift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shift, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(shift, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, shift]);
  const gradient = svgId(id, 'iris');
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        inset: 0,
        opacity: shift.interpolate({ inputRange: [0, 1], outputRange: [0, 0.7] }),
      }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradient} x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={colors['legend-hi']} />
            <Stop offset="0.5" stopColor={colors.diamond} />
            <Stop offset="1" stopColor={colors.gold} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradient})`} />
      </Svg>
    </Animated.View>
  );
}
