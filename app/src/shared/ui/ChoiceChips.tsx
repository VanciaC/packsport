import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import type { SegmentedOption } from './Segmented';
import { usePressScale } from './usePressScale';

/**
 * Mutually exclusive choices as pills that wrap on several lines, for lists too long for
 * `Segmented` (the five football positions). Read as a group of radio buttons. The chosen pill
 * is filled and ticked, so the choice reads at a glance even without colours (#138).
 */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  label,
  disabled = false,
}: {
  options: readonly SegmentedOption<T>[];
  /** Null while nothing is chosen. */
  value: T | null;
  onChange: (value: T) => void;
  /** What the choice is about, read before the options, e.g. "Poste préféré". */
  label: string;
  disabled?: boolean;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row flex-wrap gap-2"
    >
      {options.map((option) => (
        <Chip
          key={option.value}
          label={option.label}
          selected={option.value === value}
          disabled={disabled}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

function Chip({
  label,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const press = usePressScale(0.94);
  return (
    <Animated.View style={press.style}>
      <Pressable
        {...press.handlers}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        className={`min-h-10 flex-row items-center justify-center gap-1.5 rounded-full border-2 px-4 ${
          selected ? 'border-brand bg-brand' : 'border-line bg-surface active:bg-raised'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        {selected ? (
          <Icon name="check" color={colors['on-brand']} size={16} strokeWidth={3} />
        ) : null}
        <Text className={`font-body-semibold text-sm ${selected ? 'text-on-brand' : 'text-ink'}`}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
