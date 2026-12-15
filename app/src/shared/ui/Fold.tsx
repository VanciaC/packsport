import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Collapse } from './Collapse';
import { Icon } from './Icon';

/**
 * A section that folds (#281): a title and what is inside in short, a line or several, then a chevron; a tap
 * opens it under the title. Folded, the page stays short and it already answers the
 * question most of the time ("Point fort : Vitesse"). `summary` stays under the title when open.
 */
export function Fold({
  title,
  summary,
  initiallyOpen = false,
  children,
}: {
  title: string;
  /** Never cut: a long line wraps. Several: one under the other. */
  summary?: string | readonly string[];
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const summaries = typeof summary === 'string' ? [summary] : (summary ?? []);
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-surface">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={[title, ...summaries].join(', ')}
        onPress={() => setOpen(!open)}
        className="min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-raised"
      >
        <View className="min-w-0 flex-1">
          <Text className="font-display-bold text-lg uppercase text-ink">{title}</Text>
          {summaries.map((line) => (
            <Text key={line} className="font-body text-sm text-ink-muted">
              {line}
            </Text>
          ))}
        </View>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron-right" size={20} color={open ? colors.brand : colors['ink-muted']} />
        </View>
      </Pressable>
      <Collapse open={open}>
        <View className="gap-4 border-t border-line p-4">{children}</View>
      </Collapse>
    </View>
  );
}
