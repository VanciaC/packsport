/** The crest beside the name on a wide window, and the gap between them. */
export const WIDE_CREST = 64;
export const CREST_GAP = 12;

/** Below this, the text column of a side would not hold "5 joueurs" and the "Ton équipe" tag. */
export const MIN_TEXT_WIDTH = 120;

/** The gap between each side and the score, on a wide window. */
export const CENTER_GAP = 16;

/**
 * Added to the measured name: a layout width is rounded to the pixel, so a name 210.4 px wide
 * reads 210 and would wrap its last word in a column of exactly that width.
 */
export const ROUNDING_ROOM = 2;

/**
 * The width of each side of the scoreboard on a wide window (#289): both take the width of the
 * longer name on one line, so neither is cut and the score stays in the middle; when the board is
 * too narrow for that, each side takes half of what the score leaves, and the names wrap.
 * `undefined` until the names and the board are measured: the sides then share the room.
 */
export function scoreboardSideWidth({
  names,
  board,
  center,
}: {
  /** The widths of the two names on one line, in pixels. */
  names: readonly [number | undefined, number | undefined];
  /** The width of the row holding the sides and the score. */
  board: number | undefined;
  /** The width of the score between them. */
  center: number | undefined;
}): number | undefined {
  const [left, right] = names;
  if (left === undefined || right === undefined || board === undefined || center === undefined) {
    return undefined;
  }
  const wanted =
    WIDE_CREST + CREST_GAP + Math.max(left + ROUNDING_ROOM, right + ROUNDING_ROOM, MIN_TEXT_WIDTH);
  const room = Math.floor((board - center - 2 * CENTER_GAP) / 2);
  return Math.max(0, Math.min(Math.ceil(wanted), room));
}
