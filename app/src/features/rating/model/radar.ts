/**
 * Geometry of the radar chart (US-48), without React so it can be unit tested. The chart is a
 * square of `size` points; branch 0 points up and the others follow clockwise, one per
 * category in the order the API sends them (RG-12).
 */

/** Branches go from 0 at the center to 10 at the tip (RG-13). */
export const RADAR_MAX = 10;

/** Reference outlines drawn behind the shapes (RG-13). */
export const RADAR_RINGS = [2, 4, 6, 8, 10] as const;

export type Point = { x: number; y: number };

export type RadarFrame = {
  /** Width and height of the drawing. */
  size: number;
  /** Room kept around the outer ring for the branch labels. */
  margin: number;
};

/** Distance from the center to the tip of a branch. */
export function radius({ size, margin }: RadarFrame): number {
  return size / 2 - margin;
}

/**
 * Where `value` sits on branch `index` of `count`. Values are clamped to 0..10, so a bad value
 * can never draw outside the chart.
 */
export function pointOn(frame: RadarFrame, count: number, index: number, value: number): Point {
  const angle = (2 * Math.PI * index) / count - Math.PI / 2;
  const distance = (radius(frame) * clamp(value, 0, RADAR_MAX)) / RADAR_MAX;
  const center = frame.size / 2;
  return {
    x: round(center + distance * Math.cos(angle)),
    y: round(center + distance * Math.sin(angle)),
  };
}

/**
 * The `points` attribute of an SVG polygon through one value per branch. A missing value
 * (fewer than three raters, RG-09) sits at the center: the shape stays closed and shows plainly
 * that nothing is known on that branch yet.
 */
export function polygonPoints(frame: RadarFrame, values: readonly (number | null | undefined)[]) {
  return values
    .map((value, index) => pointOn(frame, values.length, index, value ?? 0))
    .map(({ x, y }) => `${x},${y}`)
    .join(' ');
}

/** A reference outline at the same `level` on every branch. */
export function ringPoints(frame: RadarFrame, count: number, level: number) {
  return polygonPoints(
    frame,
    Array.from({ length: count }, () => level),
  );
}

/** Where a branch's label goes: just past the tip, in the margin. */
export function labelPoint(frame: RadarFrame, count: number, index: number): Point {
  const tip = pointOn(frame, count, index, RADAR_MAX);
  const center = frame.size / 2;
  const push = frame.margin * 0.55;
  const length = Math.hypot(tip.x - center, tip.y - center) || 1;
  return {
    x: round(tip.x + ((tip.x - center) / length) * push),
    y: round(tip.y + ((tip.y - center) / length) * push),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Two decimals are plenty on screen and keep the SVG short and the tests readable. */
function round(value: number) {
  return Math.round(value * 100) / 100;
}
