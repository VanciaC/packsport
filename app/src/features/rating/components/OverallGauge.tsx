import { useEffect, useState } from 'react';
import { Animated, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { useReducedMotion } from '@/shared/ui';

import { formatRating, gaugeRatio } from '../model/cardDisplay';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** How long the ring takes to fill, in ms: a short wind-up, like a speedometer. */
const FILL_MS = 900;

/**
 * The overall rating as a medal (#251, #254): the figure in yellow on a night-blue disc, in a
 * yellow ring that fills up to the rating out of 10. When the card opens, the ring draws itself
 * while the figure counts up with it, then the medal pops and a halo lights up around it. All of
 * it at once under reduced motion. Night blue and yellow are the card's colours in both themes,
 * so the medal stands out on a white card, a dark one and the yellow card of the desktop.
 */
export function OverallGauge({
  value,
  size = 104,
}: {
  value: number | null | undefined;
  /** Width and height in points, halo included: 104 on the phone card, larger on the desktop. */
  size?: number;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const ratio = gaugeRatio(value);
  const shown = value !== null && value !== undefined;
  const stroke = Math.round(size * 0.08);
  // The halo needs room around the medal: the medal sits inside a margin of the drawing.
  const halo = Math.round(size * 0.08);
  const radius = size / 2 - halo - stroke / 2;
  const circumference = 2 * Math.PI * radius;

  const [fill] = useState(() => new Animated.Value(reduced ? ratio : 0));
  const [pop] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [counted, setCounted] = useState(reduced ? ratio : 0);
  useEffect(() => {
    if (reduced) {
      fill.setValue(ratio);
      pop.setValue(1);
      return;
    }
    // The figure follows the ring: 7.4 counts 0.0, 0.1… up to 7.4.
    const id = fill.addListener(({ value: at }) => setCounted(at));
    pop.setValue(0);
    const animation = Animated.sequence([
      Animated.timing(fill, {
        toValue: ratio,
        duration: FILL_MS,
        // SVG attributes and a listener: not on the native driver.
        useNativeDriver: false,
      }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: false }),
    ]);
    animation.start();
    return () => {
      animation.stop();
      fill.removeListener(id);
    };
  }, [fill, pop, ratio, reduced]);

  const offset = fill.interpolate({ inputRange: [0, 1], outputRange: [circumference, 0] });
  const center = size / 2;
  // While it counts, the figure at the ring's tip; the exact value once still, or when locked.
  const figure = shown && !reduced && counted < ratio ? Math.round(counted * 100) / 10 : value;

  return (
    <Animated.View
      accessible
      accessibilityLabel={
        shown ? `Note globale ${formatRating(value)} sur 10` : 'Note globale masquée'
      }
      // Animated views are styled inline: className is not applied to them.
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
      }}
    >
      {/* Starts at the top and turns clockwise. */}
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        {/* The halo: lights up once the ring is full. */}
        {shown ? (
          <AnimatedCircle
            cx={center}
            cy={center}
            r={size / 2 - halo / 2}
            stroke={colors.highlight}
            strokeWidth={halo}
            strokeOpacity={pop.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] })}
            fill="none"
          />
        ) : null}
        {/* The medal: a night-blue disc, the ring's track faint on it. */}
        <Circle cx={center} cy={center} r={radius + stroke / 2} fill={colors['on-highlight']} />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.highlight}
          strokeOpacity={0.22}
          strokeWidth={stroke}
          fill="none"
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={colors.highlight}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          fill="none"
        />
      </Svg>
      <Text
        style={{ fontSize: Math.round(size * 0.32), lineHeight: Math.round(size * 0.34) }}
        className="font-display text-highlight"
      >
        {formatRating(figure)}
      </Text>
      <Text
        style={{ fontSize: Math.max(9, Math.round(size * 0.085)) }}
        className="font-body-bold uppercase tracking-widest text-highlight"
      >
        Globale
      </Text>
    </Animated.View>
  );
}
