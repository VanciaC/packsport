import type { ComponentRef, Ref } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { useTheme } from '@/shared/theme';

type Props = Omit<TextInputProps, 'className'> & {
  label: string;
  hint?: string;
  /** What is wrong with the value: outlines the field in red and replaces the hint. */
  error?: string | null;
  /** To focus the input again, e.g. after adding a name to keep typing the next one. */
  ref?: Ref<TextFieldInput>;
};

/** What a `ref` on a TextField points to: the input, to call `focus()` on. */
export type TextFieldInput = ComponentRef<typeof TextInput>;

/** A labelled input. The label is tied to the input for screen readers (spec: accessibility). */
export function TextField({ label, hint, error, ...input }: Props) {
  const { colors } = useTheme();
  return (
    <View className="gap-1.5">
      <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        aria-invalid={error ? true : undefined}
        placeholderTextColor={colors['ink-muted']}
        className={`min-h-12 rounded-2xl bg-surface px-4 font-body text-base text-ink ${
          error ? 'border-2 border-danger' : 'border border-line focus:border-brand'
        }`}
        {...input}
      />
      {error ? (
        // Said in words too, not only by the red outline; read out as it appears.
        <Text accessibilityLiveRegion="polite" className="font-body-semibold text-xs text-danger">
          {error}
        </Text>
      ) : hint ? (
        <Text className="font-body text-xs text-ink-muted">{hint}</Text>
      ) : null}
    </View>
  );
}
