import { useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { usePressScale } from './usePressScale';

type Props = {
  label: string;
  onPress: () => void;
  /**
   * primary: the one action of the screen, filled. secondary: outlined, for the others.
   * danger: outlined in red, for what can't be undone in one tap (logout).
   * inverse: filled the other way round, for the main action on a block already in the brand
   * colour (a picked row), where a primary button would vanish.
   */
  variant?: 'primary' | 'secondary' | 'danger' | 'inverse';
  /**
   * sm: a compact button for dense pages and toolbars (40 px high). xs: the actions on a row of a
   * list (32 px high), under or beside a name.
   */
  size?: 'md' | 'sm' | 'xs';
  /** An icon before the label. */
  icon?: IconName;
  /**
   * Only the icon, in a square block: for the actions on a row on a phone, where labels would
   * stack under the name (#289). The label is still read by screen readers.
   */
  iconOnly?: boolean;
  loading?: boolean;
  disabled?: boolean;
  /**
   * Keep the label on one line, so the button keeps its height whatever the label: it shrinks
   * to fit on native, and ends with an ellipsis on the web as a last resort. For buttons side by
   * side whose label changes.
   */
  fit?: boolean;
  /** What screen readers say, when the label alone is too short: "Lien de récupération de Zizou". */
  accessibilityLabel?: string;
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
  size = 'md',
  icon,
  iconOnly = false,
  loading = false,
  disabled = false,
  fit = false,
  accessibilityLabel,
}: Props) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const inverse = variant === 'inverse';
  // Filled, with the darting arrow: the main action, on the page or on a brand-coloured block.
  const primary = variant === 'primary' || inverse;
  const ink = inverse ? colors.brand : colors['on-brand'];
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
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: inactive, busy: loading }}
        disabled={inactive}
        onPress={onPress}
        // A square block is small for a thumb: the touch area reaches 44 px around it.
        hitSlop={iconOnly ? 6 : undefined}
        className={`items-center justify-center rounded-md ${
          iconOnly
            ? size === 'xs'
              ? 'h-8 w-9'
              : size === 'sm'
                ? 'h-10 w-11'
                : 'h-[52px] w-14'
            : size === 'xs'
              ? 'min-h-8 px-3'
              : size === 'sm'
                ? 'min-h-10 px-4'
                : 'min-h-[52px] px-6'
        } ${
          inverse
            ? 'bg-on-brand active:opacity-80'
            : primary
              ? 'bg-brand active:bg-brand-dark'
              : variant === 'danger'
                ? 'border-2 border-danger bg-transparent active:bg-danger-soft'
                : 'border-2 border-brand bg-transparent active:bg-brand-soft'
        } ${inactive ? 'opacity-50' : ''}`}
      >
        <View
          style={{ transform: [{ skewX: UPRIGHT }] }}
          className={`flex-row items-center justify-center ${size === 'xs' ? 'gap-1.5' : 'gap-2.5'}`}
        >
          {loading ? (
            <ActivityIndicator color={primary ? ink : colors.brand} />
          ) : (
            <>
              {icon ? (
                <Icon
                  name={icon}
                  size={
                    iconOnly
                      ? size === 'md'
                        ? 22
                        : 18
                      : size === 'xs'
                        ? 14
                        : size === 'sm'
                          ? 16
                          : 20
                  }
                  strokeWidth={2.5}
                  color={primary ? ink : variant === 'danger' ? colors.danger : colors.brand}
                />
              ) : null}
              {iconOnly && icon ? null : (
                <Text
                  numberOfLines={fit ? 1 : undefined}
                  adjustsFontSizeToFit={fit}
                  minimumFontScale={0.75}
                  className={`shrink font-display-bold uppercase tracking-wider ${
                    size === 'xs' ? 'text-sm' : size === 'sm' ? 'text-base' : 'text-lg'
                  } ${inverse ? 'text-brand' : primary ? 'text-on-brand' : variant === 'danger' ? 'text-danger' : 'text-brand'}`}
                >
                  {label}
                </Text>
              )}
              {primary && !(iconOnly && icon) ? (
                <Animated.View style={{ transform: [{ translateX: arrowX }] }}>
                  <Icon name="arrow-right" color={ink} size={20} strokeWidth={2.5} />
                </Animated.View>
              ) : null}
            </>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}
