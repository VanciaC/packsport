import { createContext } from 'react';

/**
 * How a page comes in when it gets the focus (#285): from where its content starts, in px, before
 * it settles in place. Tabs slide in from the side of the tab pressed, a page opened from
 * another one rises, a page you come back to only fades in. The background, the header and the
 * tab bar never move: only the content does. #289: further, with a zoom on pages that rise or
 * come back, and a spring that lands with a slight bounce.
 */
export type Entrance = { x: number; y: number; scale: number };

/** How far a tab's content slides in from the side of the tab pressed (#289: was 10, too shy). */
export const SLIDE = 40;
/** How far a page opened from another one rises. */
export const RISE = 28;
/** A page opened from another one grows from this size, like a card put on the table. */
export const RISE_SCALE = 0.96;
/** A page you come back to: a slight zoom along with the fade, so the change still reads. */
export const RETURN_SCALE = 0.98;

/** The entrance of a page opened from another one, or of the first page shown. */
export const RISING: Entrance = { x: 0, y: RISE, scale: RISE_SCALE };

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
  if (from === null || target < 0) return RISING;
  const origin = tabs.indexOf(from);
  if (origin < 0 || origin === target) return { x: 0, y: 0, scale: RETURN_SCALE };
  const shift = target > origin ? SLIDE : -SLIDE;
  return axis === 'x' ? { x: shift, y: 0, scale: 1 } : { x: 0, y: shift, scale: 1 };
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
