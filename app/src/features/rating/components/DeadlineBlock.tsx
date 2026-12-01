import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

import { deadline } from '../model/rateMatch';

/**
 * How long the player has left to rate (#153), in its own block like a match clock: the time
 * big, in the brand colour, turning red and beating softly under 12 h. `compact` for a match
 * in the list.
 */
export function DeadlineBlock({
  closesAt,
  compact = false,
}: {
  closesAt: string;
  compact?: boolean;
}) {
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

  const tone = urgent ? colors.danger : colors.brand;
  if (compact) {
    // Shaped like a small button (#45): side by side with "Changer de match", same height.
    return (
      <View
        accessible
        accessibilityLabel={closed ? 'Notes fermées' : `Notes fermées dans ${left}`}
        className={`min-h-10 justify-center rounded-md border-2 px-4 ${
          urgent ? 'border-danger bg-danger-soft' : 'border-brand bg-transparent'
        }`}
        style={{ transform: [{ skewX: '-8deg' }] }}
      >
        <View style={{ transform: [{ skewX: '8deg' }] }} className="flex-row items-center gap-2">
          <Animated.View style={{ opacity: beat }}>
            <Icon name="clock" color={tone} size={16} strokeWidth={2.5} />
          </Animated.View>
          <Text
            className={`font-display-bold text-base uppercase tracking-wider ${urgent ? 'text-danger' : 'text-brand'}`}
          >
            {closed ? 'Notes fermées' : `Fermé dans ${left}`}
          </Text>
        </View>
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityLabel={closed ? 'Notes fermées' : `Notes fermées dans ${left}`}
      className={`flex-row items-center gap-3 rounded-2xl border-2 ${
        urgent ? 'border-danger bg-danger-soft' : 'border-brand bg-raised'
      } ${compact ? 'px-3 py-1.5' : 'px-4 py-3'}`}
    >
      <Animated.View style={{ opacity: beat }}>
        <Icon name="clock" color={tone} size={compact ? 18 : 26} strokeWidth={2.5} />
      </Animated.View>
      <View>
        {compact ? null : (
          <Text
            className={`font-body-bold text-[11px] uppercase tracking-widest ${
              urgent ? 'text-danger' : 'text-ink-muted'
            }`}
          >
            {closed ? 'Notes fermées' : 'Notes fermées dans'}
          </Text>
        )}
        <Text
          className={`font-display uppercase ${compact ? 'text-lg leading-5' : 'text-4xl leading-9'} ${
            urgent ? 'text-danger' : 'text-brand'
          }`}
        >
          {closed ? 'Terminé' : left}
        </Text>
      </View>
    </View>
  );
}
