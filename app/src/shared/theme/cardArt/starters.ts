/**
 * The crests of the titles open to everyone (#325): they come from no badge, so they have no family
 * and no level. One plain shield for all, and a picture each, by the code of the title. The card
 * paints them in its metal, the app draws the same ones in its lists.
 */
export const STARTER = 'STARTER';

export const STARTER_CREST = 'M8 4H92V58C92 84 74 99 50 111C26 99 8 84 8 58Z';

const ICONS: Record<string, string> = {
  // A goal.
  LAST_LINE: 'M3 19V6h18v13M3 10.5h18M3 15h18M7.5 6v13M12 6v13M16.5 6v13',
  // Bricks.
  WALL: 'M3 5h18v14H3zM3 9.7h18M3 14.3h18M12 5v4.7M8 9.7v4.6M16 9.7v4.6M12 14.3V19',
  METRONOME: 'M9 3h6l4 18H5zM12 17l7-11M6.3 15h11.4',
  // A target.
  POACHER: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5',
  // A tool.
  SWISS_KNIFE:
    'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
};

/** A star for a title added later, not drawn here yet. */
const STAR = 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z';

export const starterIcon = (code: string | null | undefined): string =>
  code && Object.hasOwn(ICONS, code) ? ICONS[code]! : STAR;
