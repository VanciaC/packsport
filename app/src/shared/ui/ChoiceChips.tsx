import { Pressable, Text, View } from 'react-native';

import type { SegmentedOption } from './Segmented';

/**
 * Mutually exclusive choices as pills that wrap on several lines, for lists too long for
 * `Segmented` (the five football positions). Read as a group of radio buttons.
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
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            className={`min-h-10 items-center justify-center rounded-full border px-4 ${
              selected ? 'border-brand bg-brand' : 'border-line bg-surface active:bg-raised'
            }`}
          >
            <Text
              className={`font-body-semibold text-sm ${selected ? 'text-on-brand' : 'text-ink'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
