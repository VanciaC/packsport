import { Switch, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

/**
 * A labelled on/off switch, e.g. "Afficher sur ma carte". The platform's own switch, in the
 * theme's colours; the label is read with it by screen readers.
 */
export function Toggle({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="flex-1 font-body text-sm text-ink">{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ false: colors.line, true: colors.brand }}
        thumbColor={colors.surface}
        // React Native Web's own prop for the thumb when on (its default is teal), unknown to
        // the native types: spread so TypeScript lets it through.
        {...{ activeThumbColor: colors.surface }}
      />
    </View>
  );
}
