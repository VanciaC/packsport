import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { countdown } from './countdown';
import { Icon } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';

/**
 * A countdown as a notification (#45): a small red pill in the top right corner of a card,
 * "Plus que 71 h" to rate, "Validation auto dans 71 h" for a match. Under 12 h it fills in red
 * and beats softly; once over, it shows `closedLabel`.
 */
export function CountdownBadge({
  until,
  prefix,
  closedLabel,
  what,
}: {
  until: string;
  /** Before the time left: "Plus que", "Validation auto dans". */
  prefix: string;
  closedLabel: string;
  /** Read after the time by screen readers: "pour noter". */
  what?: string;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const { left, urgent, closed } = countdown(until);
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
        accessibilityLabel={closed ? closedLabel : `${prefix} ${left}${what ? ` ${what}` : ''}`}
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
          {closed ? closedLabel : `${prefix} ${left}`}
        </Text>
      </View>
    </Animated.View>
  );
}
