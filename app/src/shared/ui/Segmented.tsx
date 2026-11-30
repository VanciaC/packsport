import { Pressable, Text, View } from 'react-native';

export type SegmentedOption<T extends string> = { value: T; label: string };

/**
 * A row of mutually exclusive choices in one pill, e.g. the period of the card. Read as a
 * group of radio buttons by screen readers.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** What the choice is about, read before the options, e.g. "Période". */
  label: string;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      className="flex-row rounded-full border border-line bg-surface p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-9 flex-1 items-center justify-center rounded-full px-3 ${
              selected ? 'bg-brand' : 'active:bg-raised'
            }`}
          >
            <Text
              numberOfLines={1}
              className={`font-body-semibold text-sm ${selected ? 'text-on-brand' : 'text-ink-muted'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
