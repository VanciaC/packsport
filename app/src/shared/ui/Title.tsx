import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/**
 * The title of a screen, in capitals like a shirt name, with an optional line under it.
 * Screen readers announce it as a heading.
 */
export function Title({ children, subtitle }: { children: ReactNode; subtitle?: ReactNode }) {
  return (
    <View className="gap-1">
      <Text accessibilityRole="header" className="font-display-bold text-4xl uppercase text-ink">
        {children}
      </Text>
      {subtitle ? <Text className="font-body text-base text-ink-muted">{subtitle}</Text> : null}
    </View>
  );
}

/** A small capitalised label above a block: "PROCHAIN MATCH", "NOTE GLOBALE". */
export function Label({ children }: { children: ReactNode }) {
  return (
    <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
      {children}
    </Text>
  );
}
