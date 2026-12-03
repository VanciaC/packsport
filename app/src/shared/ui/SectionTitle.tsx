import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

/**
 * The title of a block inside a page, e.g. "Mon identité" or "Mon profil": a short yellow stripe,
 * like a team's colours, then the title in the display font. One size for every block, under the
 * page's `Title`. `action` sits at the end of the line.
 */
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View className="flex-row items-center gap-2">
      <View
        className="h-5 w-1.5 rounded-sm bg-brand"
        style={{ transform: [{ skewX: '-12deg' }] }}
      />
      <Text
        accessibilityRole="header"
        className="shrink font-display-bold text-xl uppercase tracking-wide text-ink"
      >
        {children}
      </Text>
      {action ? <View className="ml-auto">{action}</View> : null}
    </View>
  );
}
