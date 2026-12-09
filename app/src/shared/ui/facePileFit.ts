/** Room left for the "+3" after the faces, in pixels: its margin and up to two digits. */
export const MORE_WIDTH = 28;

/** How much each face after the first covers the one before it, in pixels. */
export function faceOverlap(size: number): number {
  return Math.round(size / 3);
}

/** Width of `shown` overlapping faces, plus the "+n" when some are left out. */
export function pileWidth(shown: number, size: number, hidden: boolean): number {
  if (shown <= 0) return hidden ? MORE_WIDTH : 0;
  return size + (shown - 1) * (size - faceOverlap(size)) + (hidden ? MORE_WIDTH : 0);
}

/**
 * How many of `count` faces fit in `width` pixels, at most `max`, the rest summed up as "+n".
 * Before the width is known (`undefined`), `max`. Always at least one face when there is one.
 */
export function fittingFaces(
  count: number,
  max: number,
  size: number,
  width: number | undefined,
): number {
  const most = Math.min(count, max);
  if (width === undefined) return most;
  for (let shown = most; shown > 1; shown--) {
    if (pileWidth(shown, size, shown < count) <= width) return shown;
  }
  return Math.min(1, count);
}
