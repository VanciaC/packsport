import { useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { usePressScale } from './usePressScale';

type Props = {
  label: string;
  onPress: () => void;
  /** primary: the one action of the screen, filled. secondary: outlined, for the others. */
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
};

/** The slant of the block, like the numbers on a jersey or a scoreboard (#146). */
const SLANT = '-8deg';
const UPRIGHT = '8deg';

/**
 * The app's button (#146, the user's choice of a sporty look): a slightly slanted block, the
 * label in condensed capitals like the titles, and for the main action an arrow that darts
 * forward when pressed or hovered. At least 52 px high, easy to hit with a thumb.
 *
 * The block is slanted with a skew, and its content skewed back the other way, so the text
 * stays upright.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: Props) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const primary = variant === 'primary';
  const inactive = disabled || loading;
  const press = usePressScale(0.97);
  const [dart] = useState(() => new Animated.Value(0));

  const moveArrow = (to: number) => {
    if (reduced) return;
    Animated.spring(dart, {
      toValue: to,
      speed: 30,
      bounciness: to === 0 ? 10 : 0,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  };
  const arrowX = dart.interpolate({ inputRange: [0, 1], outputRange: [0, 6] });

  return (
    <Animated.View
      style={[press.style, { transform: [...press.style.transform, { skewX: SLANT }] }]}
    >
      <Pressable
        onPressIn={() => {
          press.handlers.onPressIn?.();
          moveArrow(1);
        }}
        onPressOut={() => {
          press.handlers.onPressOut?.();
          moveArrow(0);
        }}
        onHoverIn={() => moveArrow(1)}
        onHoverOut={() => moveArrow(0)}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPress={onPress}
        className={`min-h-[52px] items-center justify-center rounded-md px-6 ${
          primary
            ? 'bg-brand active:bg-brand-dark'
            : 'border-2 border-brand bg-transparent active:bg-brand-soft'
        } ${inactive ? 'opacity-50' : ''}`}
      >
        <View
          style={{ transform: [{ skewX: UPRIGHT }] }}
          className="flex-row items-center justify-center gap-2.5"
        >
          {loading ? (
            <ActivityIndicator color={primary ? colors['on-brand'] : colors.brand} />
          ) : (
            <>
              <Text
                className={`font-display-bold text-lg uppercase tracking-wider ${
                  primary ? 'text-on-brand' : 'text-brand'
                }`}
              >
                {label}
              </Text>
              {primary ? (
                <Animated.View style={{ transform: [{ translateX: arrowX }] }}>
                  <Icon name="arrow-right" color={colors['on-brand']} size={20} strokeWidth={2.5} />
                </Animated.View>
              ) : null}
            </>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}
