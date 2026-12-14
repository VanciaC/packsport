import { createContext } from 'react';

/**
 * How a page comes in when it gets the focus (#285): from where its content starts, in px, before
 * it settles in place. Tabs slide in from the side of the tab pressed, a page opened from
 * another one rises, a page you come back to only fades in. The background, the header and the
 * tab bar never move: only the content does. #289: further, with a zoom on pages that rise or
 * come back. #56: softer again, the player found it too strong, with no bounce; and the sections
 * of one page (the tabs of "Mon Pack") slide in sideways, like turning a page.
 */
/**
 * How a page comes in: from an offset, at a scale. `section` (#56): from another section of the
 * same page (a tab of "Mon Pack"), so the page's top (title and tabs) stays put.
 */
export type Entrance = { x: number; y: number; scale: number; section?: boolean };

/** How far a tab's content slides in from the side of the tab pressed (#289: 10 too shy, 40 too strong). */
export const SLIDE = 24;
/** How far a page opened from another one rises. */
export const RISE = 14;
/** A page opened from another one grows from this size, like a card put on the table. */
export const RISE_SCALE = 0.985;
/** A page you come back to: a hint of zoom along with the fade, so the change still reads. */
export const RETURN_SCALE = 0.995;
/**
 * How far a section of the same page slides in sideways, from the side of its tab (#56): as
 * far as the sections of "Noter" (Joueurs, MVP, Équipe), only the content moving.
 */
export const SECTION_SLIDE = 32;

/**
 * Pages shown as the tabs of one page, in their order on screen: "Ma carte · Historique ·
 * Badges" in "Mon Pack". Going from one to another slides sideways, on a phone and a desktop.
 */
export type Sections = readonly (readonly string[])[];

/** The entrance of a page opened from another one, or of the first page shown. */
export const RISING: Entrance = { x: 0, y: RISE, scale: RISE_SCALE };

/** Which way the tabs are laid out: a row at the bottom of a phone, a column in the sidebar. */
export type TabAxis = 'x' | 'y';

/** The tab each page belongs under, for the pages that are not tabs themselves: "/match" → "/matches". */
export type TabParents = Readonly<Record<string, string>>;

/** The tab a page belongs to: itself when it is one, its parent's, or null. */
export function tabOf(
  path: string,
  tabs: readonly string[],
  parents: TabParents = {},
): string | null {
  if (tabs.includes(path)) return path;
  const parent = parents[path];
  return parent && tabs.includes(parent) ? parent : null;
}

/**
 * Where a swipe leads (#289): the tab next to the one the page belongs to, `step` 1 to the next
 * (the fingers went left), -1 to the previous; null past either end or off the tabs.
 */
export function swipeTab(
  path: string,
  step: -1 | 1,
  tabs: readonly string[],
  parents: TabParents = {},
): string | null {
  const current = tabOf(path, tabs, parents);
  if (current === null) return null;
  return tabs[tabs.indexOf(current) + step] ?? null;
}

/**
 * The entrance of `to` when the player comes from `from` (null: the first page shown).
 * `tabs` lists the tab pages in their order on screen. Coming from a page under a tab ("/match",
 * under "/matches"), a tab comes in from its side as if from that tab (#289): the move follows
 * the way the player turns.
 */
export function pageEntrance(
  from: string | null,
  to: string,
  tabs: readonly string[],
  axis: TabAxis,
  parents: TabParents = {},
  sections: Sections = [],
): Entrance {
  const section = sections.find(
    (pages) => from !== null && pages.includes(from) && pages.includes(to),
  );
  if (section && from !== to) {
    const shift = section.indexOf(to) > section.indexOf(from!) ? SECTION_SLIDE : -SECTION_SLIDE;
    return { x: shift, y: 0, scale: 1, section: true };
  }
  const target = tabs.indexOf(to);
  if (from === null || target < 0) return RISING;
  const origin = tabs.indexOf(tabOf(from, tabs, parents) ?? '');
  if (origin < 0 || origin === target) return { x: 0, y: 0, scale: RETURN_SCALE };
  const shift = target > origin ? SLIDE : -SLIDE;
  return axis === 'x' ? { x: shift, y: 0, scale: 1 } : { x: 0, y: shift, scale: 1 };
}

/** Remembers the last page shown, to tell each new page where it comes from. */
export type PageMotion = { arrive: (path: string) => Entrance };

export function pageMotion(
  tabs: readonly string[],
  axis: TabAxis,
  parents: TabParents = {},
  sections: Sections = [],
): PageMotion {
  let previous: string | null = null;
  return {
    arrive: (path) => {
      const entrance = pageEntrance(previous, path, tabs, axis, parents, sections);
      previous = path;
      return entrance;
    },
  };
}

/** Given by a layout with tabs; without one, every page rises. */
export const PageMotionContext = createContext<PageMotion | null>(null);
