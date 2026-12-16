/** The options' sheet of the editor on a phone (#338), without React. */

/** A flick: this fast, in px per ms, the sheet goes where it was thrown. */
const FLICK = 0.35;

/** Where the sheet goes once let go: true for the whole screen. `y`: from 0, open, to `rest`. */
export function sheetOpens(y: number, speed: number, rest: number): boolean {
  if (Math.abs(speed) > FLICK) return speed < 0;
  return y < rest / 2;
}
