import { useState } from 'react';
import { Animated } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './motion';

/**
 * A small squeeze while a button or a pill is pressed, released with a spring: the tap feels
 * taken into account before anything else happens. Spread `handlers` on the Pressable and put
 * `style` on an Animated.View around it.
 */
export function usePressScale(pressedScale = 0.96) {
  const reduced = useReducedMotion();
  // In state rather than a ref: created once, and readable while rendering.
  const [scale] = useState(() => new Animated.Value(1));
  const to = (value: number) =>
    Animated.spring(scale, {
      toValue: value,
      speed: 40,
      bounciness: value === 1 ? 8 : 0,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  const handlers: { onPressIn?: () => void; onPressOut?: () => void } = reduced
    ? {}
    : { onPressIn: () => to(pressedScale), onPressOut: () => to(1) };
  return { style: { transform: [{ scale }] }, handlers };
}
