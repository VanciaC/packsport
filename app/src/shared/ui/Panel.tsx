import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { SectionTitle } from './SectionTitle';

/**
 * A framed block of a page with its title in the display font (#146), e.g. "Mon identité" or
 * "Sur le terrain": groups what belongs together, so a long page reads as a few blocks.
 */
export function Panel({
  title,
  hint,
  dense = false,
  action,
  children,
}: {
  title: string;
  /** A small link or button at the end of the title line, e.g. "Historique". */
  action?: ReactNode;
  /** Tighter padding, for pages that should fit on one screen. */
  dense?: boolean;
  /** One line under the title. */
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View
      className={`rounded-2xl border border-line bg-surface ${dense ? 'gap-3 p-4' : 'gap-4 p-5'}`}
    >
      <View className="gap-1">
        <SectionTitle action={action}>{title}</SectionTitle>
        {hint ? <Text className="font-body text-sm text-ink-muted">{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}
