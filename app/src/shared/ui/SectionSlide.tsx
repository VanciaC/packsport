import { useEffect, useState, type ReactNode } from 'react';
import { Animated } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { useWideLayout } from './useWideLayout';

/**
 * A section of a page coming in from the side the player is going to (#45, #56): "Noter"
 * (Joueurs, MVP, Équipe) and "Mon Pack" (Ma carte, Historique, Badges). Give it the section as its
 * `key`, so each new section slides in; `direction` 1 from the right, -1 from the left.
 */
export function SectionSlide({ direction, children }: { direction: 1 | -1; children: ReactNode }) {
  const wide = useWideLayout();
  const reduced = useReducedMotion();
  const [enter] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    // Reduced motion is known after the first render: the section then simply shows.
    if (reduced) {
      enter.setValue(1);
      return;
    }
    const spring = Animated.spring(enter, {
      toValue: 1,
      speed: 16,
      bounciness: 4,
      useNativeDriver: NATIVE_DRIVER,
    });
    spring.start();
    return () => spring.stop();
  }, [enter, reduced]);
  // Styled inline: className is not applied to Animated views.
  return (
    <Animated.View
      style={{
        gap: wide ? 24 : 20,
        opacity: enter,
        transform: [
          {
            translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [32 * direction, 0] }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
