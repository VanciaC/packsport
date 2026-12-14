import { createContext, useContext, type ComponentRef } from 'react';
import type { View } from 'react-native';

/**
 * The scroll of the page a view is in (#56), given by `Screen`: where it is, how tall the window
 * and the content are, and a smooth scroll to a place.
 */
export type ScreenScroll = {
  y: () => number;
  viewport: () => number;
  content: () => number;
  scrollTo: (y: number) => void;
  /** Where to scroll for `view` to show at the top of the window, with a small margin. */
  topOf: (view: ComponentRef<typeof View> | null, then: (y: number) => void) => void;
};

export const ScreenScrollContext = createContext<ScreenScroll | null>(null);

export function useScreenScroll(): ScreenScroll | null {
  return useContext(ScreenScrollContext);
}

/**
 * Where the page should scroll when a section of `from` px high gives way to one of `to` px
 * (#56), or null to stay. It stays unless the window would end below the new content: then it
 * goes up just enough, and never above `sectionTop`, the place that shows the section's start.
 */
export function sectionScroll({
  y,
  viewport,
  content,
  from,
  to,
  sectionTop,
}: {
  y: number;
  viewport: number;
  content: number;
  from: number;
  to: number;
  sectionTop: number;
}): number | null {
  const lowest = Math.max(0, content - from + to - viewport);
  const target = Math.min(y, lowest, Math.max(y > sectionTop ? sectionTop : y, 0));
  return target < y - 1 ? target : null;
}
