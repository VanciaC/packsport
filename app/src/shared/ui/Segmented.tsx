import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View, type LayoutChangeEvent } from 'react-native';

import { useTheme } from '@/shared/theme';

import { NATIVE_DRIVER, useReducedMotion } from './motion';

/** `dot`: a small red dot after the label, for news on that option (a new match card). */
export type SegmentedOption<T extends string> = { value: T; label: string; dot?: boolean };

/** Space between the pill's border and the options (the `p-1` class). */
const INSET = 4;

/** Below this width, an option gets smaller text on up to two lines ("Dernier / match"). */
const TIGHT_SEGMENT = 96;

/**
 * A row of mutually exclusive choices in one pill, e.g. the period of the card. Read as a
 * group of radio buttons by screen readers. The filled highlight slides to the chosen option
 * (#138), so the eye follows the change; nothing is highlighted while no option matches.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled = false,
}: {
  options: readonly SegmentedOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** What the choice is about, read before the options, e.g. "Période". */
  label: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [offset] = useState(() => new Animated.Value(0));
  const index = options.findIndex((option) => option.value === value);
  const segment = options.length > 0 ? (width - INSET * 2) / options.length : 0;
  // Four options on a phone: a word cut ("Dernie…") is worse than a second line.
  const tight = segment > 0 && segment < TIGHT_SEGMENT;

  useEffect(() => {
    if (index < 0 || segment === 0) return;
    const target = index * segment;
    if (reduced) {
      offset.setValue(target);
      return;
    }
    Animated.spring(offset, {
      toValue: target,
      speed: 20,
      bounciness: 6,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [index, segment, reduced, offset]);

  const onLayout = (event: LayoutChangeEvent) => {
    const first = width === 0;
    setWidth(event.nativeEvent.layout.width);
    // On the first layout the highlight starts in place, without sliding in from the left.
    if (first && index >= 0) {
      offset.setValue(index * ((event.nativeEvent.layout.width - INSET * 2) / options.length));
    }
  };

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={onLayout}
      className={`flex-row rounded-full border border-line bg-surface p-1 ${disabled ? 'opacity-60' : ''}`}
    >
      {index >= 0 && segment > 0 ? (
        // Styled inline: className is not applied to Animated views.
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: INSET,
            bottom: INSET,
            left: INSET,
            width: segment,
            borderRadius: 999,
            backgroundColor: colors.brand,
            transform: [{ translateX: offset }],
          }}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.dot ? `${option.label}, nouveau` : option.label}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            className={`min-h-9 min-w-0 flex-1 flex-row items-center justify-center gap-1.5 rounded-full ${
              tight ? 'px-1.5' : 'px-3'
            } ${selected ? '' : 'active:bg-raised'}`}
          >
            <Text
              numberOfLines={tight ? 2 : 1}
              className={`flex-shrink text-center font-body-semibold ${tight ? 'text-xs leading-4' : 'text-sm'} ${
                selected ? 'text-on-brand' : 'text-ink-muted'
              }`}
            >
              {option.label}
            </Text>
            {option.dot ? <View className="h-2 w-2 rounded-full bg-danger" /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
