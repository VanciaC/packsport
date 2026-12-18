import { useEffect, useId, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { mix, WHITE } from '@/shared/theme/cardArt';
import { useReducedMotion } from '@/shared/ui';

const STAR = 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z';
const TWINKLE = 'M0 -5 Q0.6 -0.6 5 0 Q0.6 0.6 0 5 Q-0.6 0.6 -5 0 Q-0.6 -0.6 0 -5 Z';
/** A sweep every few seconds: the light crosses in the first part, then rests. */
const PERIOD = 3200;
const SWEEP = 0.28;

/**
 * The star of a best rating (#367): filled in the card's colour, lit from the top. With an aura,
 * a light sweeps across it now and then, like the foil of a trading card, and a small spark in
 * the aura's colour flashes on its top point as the light passes. Still when the card is paused,
 * turned over, or motion is reduced.
 */
export function BestStar({
  color,
  size = 15,
  aura,
  animated = true,
}: {
  color: string;
  size?: number;
  /** The aura's main colour, when the card has one. */
  aura?: string | null;
  animated?: boolean;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduced = useReducedMotion();
  const moving = Boolean(aura) && animated && !reduced;
  const [at, setAt] = useState(1);
  useEffect(() => {
    if (!moving) return;
    const progress = new Animated.Value(0);
    const listener = progress.addListener(({ value }) => setAt(value));
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: PERIOD,
        easing: Easing.linear,
        // Moves SVG through React state: not on the native driver.
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      progress.removeListener(listener);
    };
  }, [moving]);

  // 0 to 1 while the light crosses, then resting past the star.
  const sweep = moving ? Math.min(1, at / SWEEP) : 1;
  const band = -14 + 40 * sweep;
  // The spark flashes as the light reaches the top point.
  const spark = moving ? Math.max(0, 1 - Math.abs(sweep - 0.55) / 0.25) : 0;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <Defs>
          <LinearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={mix(color, WHITE, 0.25)} />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
          <LinearGradient id={`l${id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={WHITE} stopOpacity={0} />
            <Stop offset="0.5" stopColor={WHITE} stopOpacity={0.85} />
            <Stop offset="1" stopColor={WHITE} stopOpacity={0} />
          </LinearGradient>
          <ClipPath id={`c${id}`}>
            <Path d={STAR} />
          </ClipPath>
        </Defs>
        <Path
          d={STAR}
          fill={`url(#s${id})`}
          stroke={color}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        {moving && sweep < 1 ? (
          // The light, a slanted band crossing the star inside its outline.
          <G clipPath={`url(#c${id})`}>
            <Rect
              x={band}
              y={-6}
              width={8}
              height={36}
              fill={`url(#l${id})`}
              transform={`rotate(20 ${band + 4} 12)`}
            />
          </G>
        ) : null}
      </Svg>
      {aura && spark > 0 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: size * 0.5 - 4,
            top: -4,
            opacity: spark,
            transform: [{ scale: 0.5 + 0.5 * spark }],
          }}
        >
          <Svg width={8} height={8} viewBox="-5 -5 10 10" aria-hidden>
            <Path d={TWINKLE} fill={aura} />
            <Path d={TWINKLE} fill={WHITE} transform="scale(0.5)" />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}
