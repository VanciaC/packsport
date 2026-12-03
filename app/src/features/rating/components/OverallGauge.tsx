import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { useReducedMotion } from '@/shared/ui';

import { formatRating, gaugeRatio } from '../model/cardDisplay';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Size of the ring, and the width of its stroke. */
const SIZE = 88;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** How long the ring takes to fill, in ms: a short wind-up, like a speedometer. */
const FILL_MS = 900;

/**
 * The overall rating of the card on a phone: the figure in the middle of a yellow ring that fills
 * up to the rating out of 10, drawing itself when the card opens (none under reduced motion). An
 * accent rather than a block, so the categories and the counters get the card's width.
 */
export function OverallGauge({ value }: { value: number | null | undefined }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const ratio = gaugeRatio(value);
  const [fill] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      fill.setValue(ratio);
      return;
    }
    const animation = Animated.timing(fill, {
      toValue: ratio,
      duration: FILL_MS,
      // An SVG attribute: not on the native driver.
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [fill, ratio, reduced]);
  const offset = fill.interpolate({ inputRange: [0, 1], outputRange: [CIRCUMFERENCE, 0] });
  const shown = value !== null && value !== undefined;

  return (
    <View
      accessible
      accessibilityLabel={
        shown ? `Note globale ${formatRating(value)} sur 10` : 'Note globale masquée'
      }
      style={{ width: SIZE, height: SIZE }}
      className="items-center justify-center"
    >
      {/* Starts at the top and turns clockwise. */}
      <Svg
        width={SIZE}
        height={SIZE}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={colors.line}
          strokeWidth={STROKE}
          fill={colors.canvas}
        />
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={colors.highlight}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          strokeDashoffset={offset}
          fill="none"
        />
      </Svg>
      <Text className="font-display text-4xl leading-none text-ink">{formatRating(value)}</Text>
      <Text className="font-body-bold text-[9px] uppercase tracking-widest text-ink-muted">
        Globale
      </Text>
    </View>
  );
}
