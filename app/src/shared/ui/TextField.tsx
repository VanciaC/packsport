import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { useTheme } from '@/shared/theme';

type Props = Omit<TextInputProps, 'className'> & {
  label: string;
  hint?: string;
};

/** A labelled input. The label is tied to the input for screen readers (spec: accessibility). */
export function TextField({ label, hint, ...input }: Props) {
  const { colors } = useTheme();
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-ink">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={colors['ink-muted']}
        className="min-h-12 rounded-lg border border-line bg-surface px-3 text-base text-ink focus:border-brand"
        {...input}
      />
      {hint ? <Text className="text-xs text-ink-muted">{hint}</Text> : null}
    </View>
  );
}
