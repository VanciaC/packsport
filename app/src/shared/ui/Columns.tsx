import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

import { useWideLayout } from './useWideLayout';

/**
 * The page grid on a wide window (#146): two columns of the same width, side by side, so
 * blocks keep the same size from one page to the next (home, card, profile). On a phone, the
 * columns stack. Each child is one column.
 */
export function Columns({ children }: { children: ReactNode }) {
  const wide = useWideLayout();
  const columns = Children.toArray(children);
  if (!wide) return <View className="gap-5">{columns}</View>;
  return (
    <View className="flex-row items-start gap-6">
      {columns.map((column, index) => (
        <View key={index} className="min-w-0 flex-1 gap-6">
          {column}
        </View>
      ))}
    </View>
  );
}
