import { createContext } from 'react';

/**
 * How a page comes in when it gets the focus (#285): from where its content starts, in px, before
 * it settles in place. Tabs slide in from the side of the tab pressed, a page opened from
 * another one rises, a page you come back to only fades in. The background, the header and the
 * tab bar never move: only the content does.
 */
export type Entrance = { x: number; y: number };

/** How far a tab's content slides in from the side of the tab pressed. */
export const SLIDE = 10;
/** How far a page opened from another one rises. */
export const RISE = 12;

/** Which way the tabs are laid out: a row at the bottom of a phone, a column in the sidebar. */
export type TabAxis = 'x' | 'y';

/**
 * The entrance of `to` when the player comes from `from` (null: the first page shown).
 * `tabs` lists the tab pages in their order on screen.
 */
export function pageEntrance(
  from: string | null,
  to: string,
  tabs: readonly string[],
  axis: TabAxis,
): Entrance {
  const target = tabs.indexOf(to);
  if (from === null || target < 0) return { x: 0, y: RISE };
  const origin = tabs.indexOf(from);
  if (origin < 0 || origin === target) return { x: 0, y: 0 };
  const shift = target > origin ? SLIDE : -SLIDE;
  return axis === 'x' ? { x: shift, y: 0 } : { x: 0, y: shift };
}

/** Remembers the last page shown, to tell each new page where it comes from. */
export type PageMotion = { arrive: (path: string) => Entrance };

export function pageMotion(tabs: readonly string[], axis: TabAxis): PageMotion {
  let previous: string | null = null;
  return {
    arrive: (path) => {
      const entrance = pageEntrance(previous, path, tabs, axis);
      previous = path;
      return entrance;
    },
  };
}

/** Given by a layout with tabs; without one, every page rises. */
export const PageMotionContext = createContext<PageMotion | null>(null);
