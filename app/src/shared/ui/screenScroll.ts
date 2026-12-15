import { createContext, useContext, useEffect, useRef, type ComponentRef } from 'react';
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
  /** Calls `listener` whenever the bottom of the page is in sight or close; returns the unsubscribe. */
  listenNearEnd: (listener: () => void) => () => void;
  /** Checks again whether the bottom is close, after a part of the page changed. */
  checkNearEnd: () => void;
  /**
   * Call right before a change that may shorten the page: it keeps its height while the new
   * content comes in, then scrolls up smoothly, only as much as needed, and lets go. Otherwise the
   * browser snaps the scroll up in one frame.
   */
  keepSteady: () => void;
};

export const ScreenScrollContext = createContext<ScreenScroll | null>(null);

export function useScreenScroll(): ScreenScroll | null {
  return useContext(ScreenScrollContext);
}

/**
 * The bottom of the page is in sight or close (#56): a long list shows its next part, so the page
 * loads only what is seen. Also called while the page is shorter than the window.
 */
export function useNearEnd(handler: () => void): void {
  const screen = useScreenScroll();
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => screen?.listenNearEnd(() => latest.current()), [screen]);
  // After each render of the part that listens: it may have grown, or still not fill the window.
  useEffect(() => {
    screen?.checkNearEnd();
  });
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
