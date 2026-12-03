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

/** The branch whose direction is closest to a point, for a finger dragging a tip (#45). */
export function nearestBranch(frame: RadarFrame, count: number, point: Point): number {
  const center = frame.size / 2;
  // Angle from "up", clockwise, like the branches.
  const angle = Math.atan2(point.y - center, point.x - center) + Math.PI / 2;
  const turn = (angle + 2 * Math.PI) % (2 * Math.PI);
  return Math.round((turn / (2 * Math.PI)) * count) % count;
}

/**
 * The value a point gives on branch `index` when a finger drags its tip (#45): its distance
 * along the branch, on the rating scale (`min`..10 by `step`, half points by default).
 */
export function valueOnBranch(
  frame: RadarFrame,
  count: number,
  index: number,
  point: Point,
  { min = 1, step = 0.5 }: { min?: number; step?: number } = {},
): number {
  const center = frame.size / 2;
  const angle = (2 * Math.PI * index) / count - Math.PI / 2;
  // Projected on the branch: a finger a little to the side still moves along it.
  const along = (point.x - center) * Math.cos(angle) + (point.y - center) * Math.sin(angle);
  const raw = (along / radius(frame)) * RADAR_MAX;
  return clamp(Math.round(raw / step) * step, min, RADAR_MAX);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Two decimals are plenty on screen and keep the SVG short and the tests readable. */
function round(value: number) {
  return Math.round(value * 100) / 100;
}

/**
 * The values drawn `t` of the way (0 to 1, past 1 with a spring's overshoot) from `from` to `to`
 * (#252): the shape grows out of the center when the chart opens, then glides to new values when
 * the period changes. A missing value counts as 0, the center, like in `polygonPoints`; one still
 * missing at the end stays missing. Never below 0, so an overshoot cannot cross the center.
 */
export function tweenValues(
  from: readonly (number | null | undefined)[],
  to: readonly (number | null | undefined)[],
  t: number,
): (number | null)[] {
  return to.map((target, index) => {
    if (target === null || target === undefined)
      return t >= 1 ? null : (from[index] ?? 0) * (1 - t);
    const start = from[index] ?? 0;
    return Math.max(0, start + (target - start) * t);
  });
}

/** Where the light comes from: the top left of the chart, like a floodlight over the pitch. */
const LIGHT = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };

/** From the light's opposite (0) to facing it (1). */
function lit(x: number, y: number): number {
  return round(((x * LIGHT.x + y * LIGHT.y) / (Math.hypot(x, y) || 1) + 1) / 2);
}

export type Face = { points: string; light: number };

/**
 * The shape in relief (#254): a low pyramid whose top is the center, one triangle per pair of
 * neighbour branches. A facet turned toward the light (top left) is lit (`light` near 1), one
 * turned away is in shade (near 0), so the shape reads like a cut stone.
 */
export function facets(frame: RadarFrame, values: readonly (number | null | undefined)[]): Face[] {
  const count = values.length;
  const center = frame.size / 2;
  const tips = values.map((value, index) => pointOn(frame, count, index, value ?? 0));
  return tips.map((tip, index) => {
    const next = tips[(index + 1) % count]!;
    // The facet leans toward the middle of its outer edge.
    const middle = { x: (tip.x + next.x) / 2 - center, y: (tip.y + next.y) / 2 - center };
    return {
      points: `${center},${center} ${tip.x},${tip.y} ${next.x},${next.y}`,
      light: lit(middle.x, middle.y),
    };
  });
}

/**
 * The side of the slab under the shape (#254): for each edge whose outside faces down, the band
 * from the edge to the same edge `depth` points lower. The others are hidden behind the top.
 * Lit like the facets, but darker: a side catches less light than the top.
 */
export function walls(
  frame: RadarFrame,
  values: readonly (number | null | undefined)[],
  depth: number,
): Face[] {
  const count = values.length;
  const tips = values.map((value, index) => pointOn(frame, count, index, value ?? 0));
  return tips.flatMap((tip, index) => {
    const next = tips[(index + 1) % count]!;
    // The branches turn clockwise on screen: the outside of an edge is on its left-hand normal.
    const normal = { x: next.y - tip.y, y: tip.x - next.x };
    if (normal.y <= 0) return [];
    return [
      {
        points: [tip, next, { x: next.x, y: next.y + depth }, { x: tip.x, y: tip.y + depth }]
          .map(({ x, y }) => `${x},${y}`)
          .join(' '),
        light: round(lit(normal.x, normal.y) * 0.5),
      },
    ];
  });
}
