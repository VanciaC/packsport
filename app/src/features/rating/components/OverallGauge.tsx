import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { useReducedMotion } from '@/shared/ui';

import { formatRating, gaugeRatio } from '../model/cardDisplay';

/** How long the ring takes to fill, in ms: a short wind-up, like a speedometer. */
const FILL_MS = 900;

/**
 * The overall rating (#251, #254, #257): a big figure in a fine ring that fills up to the rating
 * out of 10. When the card opens, the arc draws itself while the figure counts up with it, then
 * the figure pops. All at once under reduced motion.
 *
 * Drawn straight on the card, in its accent colour, so it belongs to it: the brand colour (yellow
 * on a dark page, night blue on a light one), night blue on the yellow card (`tone="highlight"`).
 * Inside, a little apart from the ring, a disc dressed like the category tiles of the same card.
 * A dark disc under the whole ring made a hole in the card, a see-through centre looked unfinished,
 * and a yellow arc on a disc whose edge it crossed vanished half on the yellow card.
 */
export function OverallGauge({
  value,
  size = 112,
  tone = 'surface',
}: {
  value: number | null | undefined;
  /** Width and height in points: 112 on the phone card, larger on the desktop card. */
  size?: number;
  tone?: 'surface' | 'highlight';
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const ratio = gaugeRatio(value);
  const shown = value !== null && value !== undefined;
  const onYellow = tone === 'highlight';
  const accent = onYellow ? colors['on-highlight'] : colors.brand;
  const stroke = Math.max(4, Math.round(size * 0.06));
  const radius = size / 2 - stroke / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  // The disc inside, like an idle category tile: `bg-canvas border-line` on the card, a night-blue
  // outline on the yellow card. A small gap of the card's colour sets it apart from the ring.
  const border = 2;
  const gap = Math.max(3, Math.round(size * 0.035));
  const disc = radius - stroke / 2 - gap - border / 2;

  const [fill] = useState(() => new Animated.Value(reduced ? ratio : 0));
  const [pop] = useState(() => new Animated.Value(1));
  const [counted, setCounted] = useState(reduced ? ratio : 0);
  useEffect(() => {
    if (reduced) {
      fill.setValue(ratio);
      return;
    }
    // The figure follows the arc: 7.4 counts 0.0, 0.1… up to 7.4.
    const id = fill.addListener(({ value: at }) => setCounted(at));
    pop.setValue(1);
    const animation = Animated.sequence([
      Animated.timing(fill, {
        toValue: ratio,
        duration: FILL_MS,
        // A listener drives the SVG: not on the native driver.
        useNativeDriver: false,
      }),
      Animated.timing(pop, { toValue: 1.12, duration: 120, useNativeDriver: false }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: false }),
    ]);
    animation.start();
    return () => {
      animation.stop();
      fill.removeListener(id);
    };
  }, [fill, pop, ratio, reduced]);

  // Drawn from state, not an `Animated` SVG element: the web would get `collapsable={false}` on
  // the DOM circle, with a React warning. The listener already updates `counted` on each frame.
  const offset = circumference * (1 - (reduced ? ratio : counted));
  // While it counts, the figure at the arc's tip; the exact value once still, or when locked.
  const figure = shown && !reduced && counted < ratio ? Math.round(counted * 100) / 10 : value;

  return (
    <View
      accessible
      accessibilityLabel={
        shown ? `Note globale ${formatRating(value)} sur 10` : 'Note globale masquée'
      }
      style={{ width: size, height: size }}
      className="items-center justify-center"
    >
      {/* Starts at the top and turns clockwise. */}
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={accent}
          strokeOpacity={0.16}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={disc}
          stroke={onYellow ? colors['on-highlight'] : colors.line}
          strokeWidth={border}
          fill={onYellow ? 'none' : colors.canvas}
        />
        {shown ? (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={accent}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={offset}
            fill="none"
          />
        ) : null}
      </Svg>
      <Animated.View style={{ alignItems: 'center', transform: [{ scale: pop }] }}>
        <Text
          style={{ fontSize: Math.round(size * 0.36), lineHeight: Math.round(size * 0.38) }}
          className={`font-display ${onYellow ? 'text-on-highlight' : 'text-brand'}`}
        >
          {formatRating(figure)}
        </Text>
        <Text
          style={{ fontSize: Math.max(8, Math.round(size * 0.075)), letterSpacing: 1.5 }}
          className={`font-body-bold uppercase ${onYellow ? 'text-on-highlight' : 'text-ink-muted'}`}
        >
          Globale
        </Text>
      </Animated.View>
    </View>
  );
}
