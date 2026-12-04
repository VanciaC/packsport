import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { useReducedMotion } from '@/shared/ui';

import { formatRating, gaugeRatio } from '../model/cardDisplay';

/** How long the ring takes to fill, in ms: a short wind-up, like a speedometer. */
const FILL_MS = 900;

/**
 * The overall rating (#251, #254): the figure in the middle of a ring that fills up to the rating
 * out of 10, a bright knob running at the tip of the arc. When the card opens, the arc draws
 * itself while the figure counts up with it, then the figure pops. All at once under reduced
 * motion. On a plain disc: the page's colour on the phone card, night blue on the yellow card of
 * the desktop and of the new-card ceremony (`tone="highlight"`).
 *
 * The disc holds the whole ring, knob included: a yellow arc whose stroke crossed the disc's edge
 * fell half on the yellow card and vanished (seen on the ceremony). A wider, faint copy of the
 * arc under it makes it glow.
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
  const stroke = Math.round(size * 0.1);
  const knob = Math.round(stroke * 1.5);
  // The knob sticks out of the arc: the ring sits inside a margin of the disc.
  const inset = Math.round(knob / 2) + 3;
  const radius = size / 2 - inset;
  const circumference = 2 * Math.PI * radius;
  const onYellow = tone === 'highlight';
  // On the yellow card the gauge is a night-blue disc with a yellow arc; elsewhere the page's.
  const disc = onYellow ? colors['on-highlight'] : colors.canvas;
  const arc = colors.highlight;
  const track = onYellow ? colors.highlight : colors.line;
  const dash = `${circumference} ${circumference}`;

  const [fill] = useState(() => new Animated.Value(reduced ? ratio : 0));
  const [pop] = useState(() => new Animated.Value(1));
  const [twinkle] = useState(() => new Animated.Value(0));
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
        // SVG attributes and a listener: not on the native driver.
        useNativeDriver: false,
      }),
      Animated.timing(pop, { toValue: 1.12, duration: 120, useNativeDriver: false }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: false }),
      // Then the knob twinkles, like the selected value of the radar chart: it draws the eye.
      Animated.loop(
        Animated.timing(twinkle, { toValue: 1, duration: 1600, useNativeDriver: false }),
      ),
    ]);
    animation.start();
    return () => {
      animation.stop();
      fill.removeListener(id);
    };
  }, [fill, pop, twinkle, ratio, reduced]);

  // Drawn from state, not an `Animated` SVG element: the web would get `collapsable={false}` on
  // the DOM circle, with a React warning. The listener already updates `counted` on each frame.
  const offset = circumference * (1 - (reduced ? ratio : counted));
  const turn = fill.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const center = size / 2;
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
        <Circle cx={center} cy={center} r={size / 2} fill={disc} />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={track}
          strokeOpacity={onYellow ? 0.2 : 1}
          strokeWidth={stroke}
          fill="none"
        />
        {shown ? (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={arc}
            strokeOpacity={0.25}
            strokeWidth={stroke * 1.9}
            strokeLinecap="round"
            strokeDasharray={dash}
            strokeDashoffset={offset}
            fill="none"
          />
        ) : null}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={arc}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={dash}
          strokeDashoffset={offset}
          fill="none"
        />
      </Svg>
      {/* The knob: a dot at the top of a layer that turns with the arc, so it rides its tip. */}
      {shown ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: size,
            height: size,
            alignItems: 'center',
            paddingTop: inset - knob / 2,
            transform: [{ rotate: turn }],
          }}
        >
          <View
            style={{ width: knob, height: knob, alignItems: 'center', justifyContent: 'center' }}
          >
            {reduced ? null : (
              <Animated.View
                style={{
                  position: 'absolute',
                  width: knob,
                  height: knob,
                  borderRadius: knob / 2,
                  backgroundColor: arc,
                  opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }),
                  transform: [
                    { scale: twinkle.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) },
                  ],
                }}
              />
            )}
            <View
              style={{
                width: knob,
                height: knob,
                borderRadius: knob / 2,
                backgroundColor: arc,
                borderWidth: 3,
                borderColor: onYellow ? colors['on-highlight'] : colors.surface,
              }}
            />
          </View>
        </Animated.View>
      ) : null}
      <Animated.View style={{ alignItems: 'center', transform: [{ scale: pop }] }}>
        <Text
          style={{ fontSize: Math.round(size * 0.34), lineHeight: Math.round(size * 0.36) }}
          className={`font-display ${onYellow ? 'text-highlight' : 'text-ink'}`}
        >
          {formatRating(figure)}
        </Text>
        <Text
          style={{ fontSize: Math.max(8, Math.round(size * 0.075)), letterSpacing: 1 }}
          className={`font-body-bold uppercase ${onYellow ? 'text-highlight' : 'text-ink-muted'}`}
        >
          Globale
        </Text>
      </Animated.View>
    </View>
  );
}
