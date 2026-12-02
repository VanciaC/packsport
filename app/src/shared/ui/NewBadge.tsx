import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { NATIVE_DRIVER, useReducedMotion } from './motion';

/**
 * A "NEW" sticker, like on a fresh item in a game (#188): yellow, slightly tilted, and it
 * beats so the eye catches it. Reads nothing itself: the entry it sits on says what is new.
 */
export function NewBadge() {
  const reduced = useReducedMotion();
  const [beat] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 1.18, duration: 260, useNativeDriver: NATIVE_DRIVER }),
        Animated.spring(beat, {
          toValue: 1,
          speed: 12,
          bounciness: 14,
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.delay(1100),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [beat, reduced]);

  return (
    // The Animated.View only moves: className is not applied to Animated views.
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      style={{ transform: [{ rotate: '-8deg' }, { scale: beat }] }}
    >
      <View className="rounded-md border-2 border-canvas bg-highlight px-1.5 py-px">
        <Text className="font-display text-[11px] uppercase tracking-wider text-on-highlight">
          New
        </Text>
      </View>
    </Animated.View>
  );
}
