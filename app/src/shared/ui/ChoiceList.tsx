import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { Light } from './Toggle';

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  /** A second line, e.g. what the option means. */
  detail?: string;
  /** The picture in the tile on the left. */
  icon?: IconName;
  /** The picture turned the other way: a left foot. */
  mirrored?: boolean;
};

/**
 * One choice among many, as a list (#146): the positions of a sport, the strong foot. Drawn like
 * the settings of `Toggle` (#359): a bordered tile with its picture, its label and a line under
 * it; the chosen one lights up, its picture tilts and a tick pops in on the right, so the choice
 * never rests on colour alone. Read as a group of radio buttons.
 */
export function ChoiceList<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled = false,
  dense = false,
}: {
  options: readonly ChoiceOption<T>[];
  /** Null while nothing is chosen. */
  value: T | null;
  onChange: (value: T) => void;
  /** What the choice is about, read before the options, e.g. "Poste préféré". */
  label: string;
  disabled?: boolean;
  /** Shorter tiles, for pages that should fit on one screen. */
  dense?: boolean;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="gap-2">
      {options.map((option) => (
        <Tile
          key={option.value}
          option={option}
          selected={option.value === value}
          disabled={disabled}
          dense={dense}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

/** A value that springs from 0 to 1 and back, at once with reduced motion. */
function useSpring(on: boolean, bounciness: number) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    const toValue = on ? 1 : 0;
    if (reduced) value.setValue(toValue);
    else
      Animated.spring(value, {
        toValue,
        speed: 22,
        bounciness,
        useNativeDriver: NATIVE_DRIVER,
      }).start();
  }, [on, reduced, value, bounciness]);
  return value;
}

const between = (value: Animated.Value, from: number, to: number) =>
  value.interpolate({ inputRange: [0, 1], outputRange: [from, to] });

function Tile<T extends string>({
  option,
  selected,
  disabled,
  dense,
  onPress,
}: {
  option: ChoiceOption<T>;
  selected: boolean;
  disabled: boolean;
  dense: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const [held, setHeld] = useState(false);
  // The tick pops in when the tile is chosen: a small overshoot, like a ball hitting the net.
  const on = useSpring(selected, 12);
  const press = useSpring(held, 4);
  const picture = dense ? 34 : 42;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={option.detail ? `${option.label}, ${option.detail}` : option.label}
      aria-checked={selected}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setHeld(true)}
      onPressOut={() => setHeld(false)}
      className={disabled ? 'opacity-50' : ''}
    >
      {/* Styled inline, as in Toggle: className is not applied to Animated views. */}
      <Animated.View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: dense ? 52 : 64,
          paddingHorizontal: 12,
          paddingVertical: dense ? 6 : 8,
          borderRadius: 18,
          borderWidth: 2,
          overflow: 'hidden',
          borderColor: selected ? colors.brand : colors.line,
          backgroundColor: colors.raised,
          transform: [{ scale: between(press, 1, 0.98) }],
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: on }}
        >
          <Light colour={colors.brand} />
        </Animated.View>
        {option.icon ? (
          <Animated.View
            style={{
              width: picture,
              height: picture,
              flexShrink: 0,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: dense ? 11 : 13,
              backgroundColor: selected ? colors.brand : colors.canvas,
              transform: [
                { rotate: on.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-6deg'] }) },
                { scale: between(on, 1, 1.06) },
              ],
            }}
          >
            <View style={option.mirrored ? { transform: [{ scaleX: -1 }] } : undefined}>
              <Icon
                name={option.icon}
                size={dense ? 18 : 22}
                color={selected ? colors['on-brand'] : colors['ink-muted']}
              />
            </View>
          </Animated.View>
        ) : null}
        <View className="min-w-0 flex-1">
          <Text className="font-body-semibold text-[15px] leading-5 text-ink">{option.label}</Text>
          {option.detail ? (
            <Text className="font-body text-[13px] leading-[17px] text-ink-muted">
              {option.detail}
            </Text>
          ) : null}
        </View>
        <View
          style={{
            width: 26,
            height: 26,
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 13,
            borderWidth: 2,
            borderColor: selected ? colors.brand : colors['ink-muted'],
          }}
        >
          <Animated.View
            style={{
              opacity: on,
              transform: [{ scale: on }],
              width: 26,
              height: 26,
              borderRadius: 13,
              alignItems: 'center',
              justifyContent: 'center',
              // The thumb of Toggle's switch: the on-brand colour (yellow in light), its tick in brand.
              backgroundColor: colors['on-brand'],
              borderWidth: 2,
              borderColor: colors.brand,
              boxShadow: selected ? `0 0 12px ${colors.brand}66` : undefined,
            }}
          >
            <Icon name="check" color={colors.brand} size={14} strokeWidth={3} />
          </Animated.View>
        </View>
      </Animated.View>
    </Pressable>
  );
}
