import { useEffect, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './motion';

/** Depth of the 3D turn: lower is more dramatic. */
const PERSPECTIVE = 1200;

/**
 * A card with two faces that turns over around its vertical axis (#222), like a trading card in
 * the hand. The front gives the size; the back lies over it, as tall, and scrolls inside if it
 * needs more. With reduced motion, the faces cross-fade instead.
 *
 * The face turned away is hidden from screen readers and does not take taps: only one face is
 * ever there for the player.
 */
export function FlipCard({
  flipped,
  front,
  back,
}: {
  flipped: boolean;
  front: ReactNode;
  back: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [turn] = useState(() => new Animated.Value(flipped ? 1 : 0));

  useEffect(() => {
    const animation = reduced
      ? Animated.timing(turn, {
          toValue: flipped ? 1 : 0,
          duration: 180,
          useNativeDriver: NATIVE_DRIVER,
        })
      : // A spring: the card overshoots a little and settles, as if flicked.
        Animated.spring(turn, {
          toValue: flipped ? 1 : 0,
          friction: 8,
          tension: 45,
          useNativeDriver: NATIVE_DRIVER,
        });
    animation.start();
    return () => animation.stop();
  }, [flipped, reduced, turn]);

  const face = (from: string, to: string, fadeIn: boolean) =>
    reduced
      ? { opacity: turn.interpolate({ inputRange: [0, 1], outputRange: fadeIn ? [0, 1] : [1, 0] }) }
      : {
          backfaceVisibility: 'hidden' as const,
          transform: [
            { perspective: PERSPECTIVE },
            { rotateY: turn.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
          ],
        };

  return (
    <View>
      <Animated.View
        style={face('0deg', '180deg', false)}
        pointerEvents={flipped ? 'none' : 'auto'}
        {...hiddenWhen(flipped)}
      >
        {front}
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, face('180deg', '360deg', true)]}
        pointerEvents={flipped ? 'auto' : 'none'}
        {...hiddenWhen(!flipped)}
      >
        {back}
      </Animated.View>
    </View>
  );
}

/** Keeps a face out of the screen reader's way on iOS, Android and the web. */
function hiddenWhen(hidden: boolean) {
  return {
    accessibilityElementsHidden: hidden,
    importantForAccessibility: hidden ? ('no-hide-descendants' as const) : ('auto' as const),
    'aria-hidden': hidden,
  };
}
