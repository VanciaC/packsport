import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';
import { usePressScale } from './usePressScale';

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  /** A second line, e.g. the position an atout suits. */
  detail?: string;
};

/**
 * One choice among many, as a list (#146): positions, atouts (there may be many once
 * achievements unlock them). Each row shows its label, an optional detail, and a round mark
 * on the right that fills with a tick when chosen; the chosen row is framed in the brand
 * colour. Read as a group of radio buttons.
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
  /** Shorter rows, for pages that should fit on one screen. */
  dense?: boolean;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="gap-2">
      {options.map((option) => (
        <Row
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

function Row<T extends string>({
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
  const reduced = useReducedMotion();
  const press = usePressScale(0.98);
  // The tick pops in when the row is chosen: a small overshoot, like a ball hitting the net.
  const [tick] = useState(() => new Animated.Value(selected ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      tick.setValue(selected ? 1 : 0);
      return;
    }
    Animated.spring(tick, {
      toValue: selected ? 1 : 0,
      speed: 22,
      bounciness: selected ? 14 : 0,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [selected, reduced, tick]);

  return (
    <Animated.View style={press.style}>
      <Pressable
        {...press.handlers}
        accessibilityRole="radio"
        accessibilityLabel={option.detail ? `${option.label}, ${option.detail}` : option.label}
        accessibilityState={{ checked: selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        className={`flex-row items-center gap-3 rounded-xl border-2 px-4 ${
          dense ? 'min-h-11 py-1.5' : 'min-h-14 py-2.5'
        } ${
          selected ? 'border-brand bg-raised' : 'border-line bg-surface active:bg-raised'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        {/* A bar on the left edge of the chosen row, as on a scoreboard line. */}
        <View
          className={`w-1 rounded-full ${dense ? 'h-6' : 'h-8'} ${selected ? 'bg-brand' : 'bg-line'}`}
        />
        <View className="flex-1">
          <Text
            className={`font-display-bold uppercase tracking-wide ${dense ? 'text-base' : 'text-lg'} ${
              selected ? 'text-brand' : 'text-ink'
            }`}
          >
            {option.label}
          </Text>
          {option.detail ? (
            <Text className="font-body text-xs text-ink-muted">{option.detail}</Text>
          ) : null}
        </View>
        <View
          className={`h-7 w-7 items-center justify-center rounded-full border-2 ${
            selected ? 'border-brand' : 'border-line'
          }`}
        >
          <Animated.View
            style={{
              opacity: tick,
              transform: [{ scale: tick }],
              width: 22,
              height: 22,
              borderRadius: 11,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.brand,
            }}
          >
            <Icon name="check" color={colors['on-brand']} size={14} strokeWidth={3} />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
