import type { ReactNode } from 'react';
import { View } from 'react-native';

/**
 * A rounded panel. `highlight` is the yellow block of the mock-ups, kept for what matters most
 * on a screen (the player card, the match to rate): one per screen at most.
 */
export function Card({
  children,
  highlight = false,
}: {
  children: ReactNode;
  highlight?: boolean;
}) {
  return (
    <View
      className={`gap-3 rounded-3xl p-5 ${
        highlight ? 'bg-highlight' : 'border border-line bg-surface'
      }`}
    >
      {children}
    </View>
  );
}
