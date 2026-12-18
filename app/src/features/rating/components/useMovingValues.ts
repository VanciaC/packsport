import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import { useReducedMotion } from '@/shared/ui';

import { tweenValues } from '../model/radarBadge';

/**
 * The values to draw, moving (#252): out of the center when the chart opens, then gliding to new
 * values (another period), with a spring's small overshoot. Straight to the values when motion
 * is reduced, or when `animate` is false (the editable chart follows the finger).
 */
export function useMovingValues(
  values: readonly (number | null | undefined)[],
  animate: boolean,
): readonly (number | null | undefined)[] {
  const reduced = useReducedMotion();
  const moving = animate && !reduced;
  // The values as a key: a new array with the same numbers must not restart the motion.
  const key = values.map((value) => (value == null ? '' : String(value))).join('|');
  const [shown, setShown] = useState<readonly (number | null | undefined)[]>(() =>
    moving ? values.map(() => 0) : values,
  );
  // Where the shape is now, to start the next motion from there.
  const current = useRef<readonly (number | null | undefined)[]>(shown);
  useEffect(() => {
    const target = key.split('|').map((part) => (part === '' ? null : Number(part)));
    if (!moving) {
      // Drawn straight from `values` below; only remember where the shape is.
      current.current = target;
      return;
    }
    const from = current.current;
    const progress = new Animated.Value(0);
    const id = progress.addListener(({ value }) => {
      const next = tweenValues(from, target, value);
      current.current = next;
      setShown(next);
    });
    const spring = Animated.spring(progress, {
      toValue: 1,
      friction: 6,
      tension: 50,
      // Drives SVG points through React state: not on the native driver.
      useNativeDriver: false,
    });
    spring.start();
    return () => {
      spring.stop();
      progress.removeListener(id);
    };
  }, [key, moving]);
  return moving ? shown : values;
}
