import { useEffect, useState } from 'react';
import { Animated, Easing, Text, type TextProps } from 'react-native';

import { useReducedMotion } from './motion';

/**
 * A number that counts up to its value, like a scoreboard (#54): from 0 when it appears, from
 * the previous value when it changes (another period). Straight to the value when the system
 * reduces motion. The text props style it like any Text.
 */
export function CountUp({
  value,
  durationMs = 700,
  ...text
}: { value: number; durationMs?: number } & Omit<TextProps, 'children'>) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const [shown, setShown] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) return;
    const from = shown;
    progress.setValue(0);
    const id = progress.addListener(({ value: ratio }) =>
      setShown(Math.round(from + (value - from) * ratio)),
    );
    Animated.timing(progress, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.out(Easing.cubic),
      // The listener reads the value on the JavaScript side.
      useNativeDriver: false,
    }).start();
    return () => progress.removeListener(id);
    // Only a new value restarts the count; `shown` is where it starts from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduced, durationMs, progress]);

  // Reduced motion: the value itself, no count.
  return <Text {...text}>{reduced ? value : shown}</Text>;
}
