import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/** A named part of a `Panel`, e.g. "Pied fort": its name in small capitals, like a field's label. */
export function Labelled({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-1.5">
      <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
        {label}
      </Text>
      {children}
      {hint ? <Text className="font-body text-xs text-ink-muted">{hint}</Text> : null}
    </View>
  );
}
