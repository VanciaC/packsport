import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { deadline } from '../model/rateMatch';

/**
 * How long the player has left to rate (#45), as a notification: a small red pill in the top
 * right corner of a card, "Plus que 71 h". Under 12 h it fills in red and beats softly.
 */
export function DeadlineBadge({ closesAt }: { closesAt: string }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const { left, urgent, closed } = deadline(closesAt);
  const [beat] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!urgent || closed || reduced) {
      beat.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beat, { toValue: 0.55, duration: 700, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(beat, { toValue: 1, duration: 700, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [urgent, closed, reduced, beat]);

  // className is not applied to Animated views: the pill is a plain View, inside one that fades.
  return (
    <Animated.View style={{ opacity: beat }}>
      <View
        accessible
        accessibilityLabel={closed ? 'Notes fermées' : `Plus que ${left} pour noter`}
        className={`flex-row items-center gap-1.5 rounded-full border-2 border-danger px-3 py-1 ${
          urgent ? 'bg-danger' : 'bg-danger-soft'
        }`}
      >
        <Icon
          name="clock"
          color={urgent ? colors.surface : colors.danger}
          size={14}
          strokeWidth={2.5}
        />
        <Text
          className={`font-display-bold text-sm uppercase tracking-wider ${
            urgent ? 'text-surface' : 'text-danger'
          }`}
        >
          {closed ? 'Notes fermées' : `Plus que ${left}`}
        </Text>
      </View>
    </Animated.View>
  );
}
