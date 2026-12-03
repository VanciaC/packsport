import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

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
        <View className="flex-row items-center gap-2">
          {/* A short yellow stripe before the title, like a team's colours. */}
          <View
            className="h-5 w-1.5 rounded-sm bg-brand"
            style={{ transform: [{ skewX: '-12deg' }] }}
          />
          <Text
            accessibilityRole="header"
            className="font-display-bold text-xl uppercase tracking-wide text-ink"
          >
            {title}
          </Text>
          {action ? <View className="ml-auto">{action}</View> : null}
        </View>
        {hint ? <Text className="font-body text-sm text-ink-muted">{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}
