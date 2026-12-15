import { useEffect, useId, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/shared/theme';
import { NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { holo, svgId } from './tierColors';

/**
 * The effects that make a metal badge finer level after level (#56), each laid over the plate:
 * brushed lines from silver, a sweep of light from gold, sparkles from platinum, cut corners from
 * diamond. None moves when the player asked for reduced motion.
 */

/** Fine lines across the plate, like brushed metal. */
export function Brushed({ color }: { color: string }) {
  return (
    <Svg style={{ position: 'absolute', inset: 0 }} width="100%" height="100%" pointerEvents="none">
      {Array.from({ length: 40 }, (_, index) => (
        <Line
          key={index}
          x1="0"
          x2="100%"
          y1={index * 6 + 2}
          y2={index * 6 + 2}
          stroke={color}
          strokeOpacity={0.12}
          strokeWidth={1}
        />
      ))}
    </Svg>
  );
}

/** Cut facets: two corners of the plate catching the light, like a gem, clear of its middle. */
export function Facets({ color }: { color: string }) {
  return (
    <Svg
      style={{ position: 'absolute', inset: 0 }}
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      pointerEvents="none"
    >
      <Path d="M0 0 L35 0 L0 30 Z M100 100 L65 100 L100 70 Z" fill={color} fillOpacity={0.22} />
    </Svg>
  );
}

/**
 * The plate of a feat (#316): a holographic edge around a night, its text in on-mythic. It fills
 * its parent, which cuts it at its rounded corners.
 */
export function MythicPlate({ edge, radius }: { edge: number; radius: number }) {
  const { colors } = useTheme();
  const id = useId();
  const light = holo(colors);
  const night = [colors['mythic-night-hi'], colors['mythic-night'], colors['mythic-night-lo']];
  const layer = (name: string, shades: string[]) => (
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={svgId(id, name)} x1="0" y1="0" x2="1" y2="1">
          {shades.map((shade, index) => (
            <Stop key={index} offset={index / (shades.length - 1)} stopColor={shade} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${svgId(id, name)})`} />
    </Svg>
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      {layer('holo', [...light, light[0]!])}
      <View
        style={{
          position: 'absolute',
          inset: edge,
          borderRadius: Math.max(0, radius - edge),
          overflow: 'hidden',
        }}
      >
        {layer('night', night)}
      </View>
    </View>
  );
}

/**
 * A band of light that sweeps across the plate now and then, like a medal turned in the light.
 * `every` is the pause between two sweeps, in ms.
 */
export function Shine({ color, every }: { color: string; every: number }) {
  const reduced = useReducedMotion();
  const id = useId();
  const [width, setWidth] = useState(0);
  const [sweep] = useState(() => new Animated.Value(0));
  const band = svgId(id, 'band');

  useEffect(() => {
    if (reduced || width === 0) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(every * Math.random()),
        Animated.timing(sweep, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(sweep, { toValue: 0, duration: 0, useNativeDriver: NATIVE_DRIVER }),
        Animated.delay(every),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, width, every, sweep]);

  if (reduced) return null;
  const bandWidth = Math.max(40, width * 0.45);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View
        style={{
          position: 'absolute',
          top: -40,
          bottom: -40,
          width: bandWidth,
          transform: [
            {
              translateX: sweep.interpolate({
                inputRange: [0, 1],
                outputRange: [-bandWidth * 1.5, width + bandWidth],
              }),
            },
            { rotate: '18deg' },
          ],
        }}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={band} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={color} stopOpacity={0} />
              <Stop offset="0.5" stopColor={color} stopOpacity={0.75} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${band})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Where the sparkles sit on a plate, in % of its size, and when each one twinkles. */
const SPARKS = [
  { x: 14, y: 18, size: 10, delay: 0 },
  { x: 82, y: 30, size: 8, delay: 700 },
  { x: 22, y: 62, size: 7, delay: 1400 },
  { x: 76, y: 70, size: 11, delay: 400 },
  { x: 50, y: 10, size: 6, delay: 1100 },
  { x: 88, y: 52, size: 6, delay: 1800 },
];

/** Four-pointed stars that twinkle on the plate: `count` of them, up to six. */
export function Sparkles({ color, count }: { color: string; count: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      {SPARKS.slice(0, count).map((spark) => (
        <Sparkle key={`${spark.x}-${spark.y}`} color={color} {...spark} />
      ))}
    </View>
  );
}

function Sparkle({
  color,
  x,
  y,
  size,
  delay,
}: {
  color: string;
  x: number;
  y: number;
  size: number;
  delay: number;
}) {
  const reduced = useReducedMotion();
  const [glow] = useState(() => new Animated.Value(reduced ? 0.8 : 0));
  useEffect(() => {
    if (reduced) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(glow, { toValue: 1, duration: 500, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(glow, { toValue: 0, duration: 700, useNativeDriver: NATIVE_DRIVER }),
        Animated.delay(1600 - delay / 2),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, delay, glow]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: `${x}%`,
        top: `${y}%`,
        opacity: glow,
        transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 10 10">
        <Path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

/** A slow pulse of the legend's aura, from 0.55 to 1: the halo breathes. */
export function usePulse(): Animated.Value | number {
  const reduced = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    if (reduced) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(pulse, {
          toValue: 0.55,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);
  return reduced ? 0.8 : pulse;
}
