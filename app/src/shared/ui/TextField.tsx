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
      <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={colors['ink-muted']}
        className="min-h-12 rounded-2xl border border-line bg-surface px-4 font-body text-base text-ink focus:border-brand"
        {...input}
      />
      {hint ? <Text className="font-body text-xs text-ink-muted">{hint}</Text> : null}
    </View>
  );
}
