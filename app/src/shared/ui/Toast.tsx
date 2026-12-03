import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { ENTER_MS, NATIVE_DRIVER, useReducedMotion } from './motion';

/** How long the message stays, in ms: long enough to be read in one glance. */
const VISIBLE_MS = 2800;

/**
 * A short message that slides in, stays a moment and goes: a confirmation ("Modifications
 * enregistrées") or, with `tone="error"`, an action that failed (#225), without pushing the page.
 * Screen readers announce it. `onHide` lets the screen clear the message; a new `id` shows the
 * same message again.
 */
export function Toast({
  message,
  id,
  onHide,
  tone = 'success',
}: {
  message: string;
  /** Changes on every save, so saving twice shows the toast twice. */
  id: number;
  onHide: () => void;
  tone?: 'success' | 'error';
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    progress.setValue(reduced ? 1 : 0);
    const show = Animated.timing(progress, {
      toValue: 1,
      duration: reduced ? 0 : ENTER_MS,
      useNativeDriver: NATIVE_DRIVER,
    });
    const hide = Animated.timing(progress, {
      toValue: 0,
      duration: reduced ? 0 : ENTER_MS,
      delay: VISIBLE_MS,
      useNativeDriver: NATIVE_DRIVER,
    });
    const sequence = Animated.sequence([show, hide]);
    sequence.start(({ finished }) => {
      if (finished) onHide();
    });
    return () => sequence.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- replays for a new id only
  }, [id]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });
  return (
    <Animated.View style={{ opacity: progress, transform: [{ translateY }] }}>
      {tone === 'error' ? (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          className="flex-row items-center gap-3 rounded-2xl border border-danger bg-danger-soft px-4 py-3"
        >
          <View className="h-6 w-6 items-center justify-center rounded-full bg-danger">
            <Text className="font-body-bold text-sm text-danger-soft">!</Text>
          </View>
          <Text className="flex-1 font-body-semibold text-sm text-danger">{message}</Text>
        </View>
      ) : (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="flex-row items-center gap-3 rounded-2xl bg-brand px-4 py-3"
        >
          <View className="h-6 w-6 items-center justify-center rounded-full bg-on-brand">
            <Icon name="check" color={colors.brand} size={16} strokeWidth={3} />
          </View>
          <Text className="flex-1 font-body-semibold text-sm text-on-brand">{message}</Text>
        </View>
      )}
    </Animated.View>
  );
}
