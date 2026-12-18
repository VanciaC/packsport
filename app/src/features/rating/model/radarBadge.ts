/**
 * #367: where the parts of the radar badge go. The badge is a hexagon; each category's label sits
 * around it, far enough that even grown (when selected) it never touches the badge, and near
 * enough that the whole fits the width it is given.
 */

/** A label's box: two lines, the category then its value; and how much it grows when selected. */
export const LABEL = { width: 56, height: 44 } as const;
export const LABEL_GROWTH = 1.18;
/** The least room between a grown label and the badge. */
const GAP = 6;
/** The badge's limits: below, a phone too narrow; above, a computer with room to spare. */
const MIN_RADIUS = 64;
const MAX_RADIUS = 132;

export type BadgeLayout = {
  /** The width it was laid out in, the height it takes, and the badge's centre. */
  width: number;
  height: number;
  cx: number;
  cy: number;
  /** The badge's corner radius, and the radius of a 10 inside its metal edge. */
  radius: number;
  scale: number;
  /** Each label's centre, in the order of the categories. */
  labels: { x: number; y: number }[];
};

/** The angle of a branch, the first one up, clockwise. */
export const branchAngle = (index: number, count: number) =>
  -Math.PI / 2 + (index * 2 * Math.PI) / count;

/** How far a grown label reaches towards the badge, along the direction of its branch. */
function reach(angle: number) {
  const half = { w: (LABEL.width * LABEL_GROWTH) / 2, h: (LABEL.height * LABEL_GROWTH) / 2 };
  return { half, along: Math.abs(Math.cos(angle)) * half.w + Math.abs(Math.sin(angle)) * half.h };
}

/**
 * The layout for a width. The badge is as large as the side labels allow (a label's centre is
 * the badge's radius, the gap and its reach away from the centre), up to `maxRadius`.
 */
export function badgeLayout(width: number, count: number, maxRadius = MAX_RADIUS): BadgeLayout {
  const angles = Array.from({ length: count }, (_, i) => branchAngle(i, count));
  let radius = Math.min(maxRadius, MAX_RADIUS);
  for (const angle of angles) {
    const cos = Math.abs(Math.cos(angle));
    if (cos < 0.01) continue;
    const { half, along } = reach(angle);
    // (radius + GAP + along) * cos + half.w <= width / 2
    radius = Math.min(radius, (width / 2 - half.w) / cos - GAP - along);
  }
  radius = Math.max(MIN_RADIUS, Math.floor(radius));
  const spots = angles.map((angle) => {
    const distance = radius + GAP + reach(angle).along;
    return { x: distance * Math.cos(angle), y: distance * Math.sin(angle) };
  });
  const halfHeight = Math.max(...angles.map((a, i) => Math.abs(spots[i]!.y) + reach(a).half.h));
  const cx = width / 2;
  const cy = Math.ceil(halfHeight);
  return {
    width,
    height: 2 * cy,
    cx,
    cy,
    radius,
    // Inside the metal edge, with a little air.
    scale: radius * 0.8,
    labels: spots.map(({ x, y }) => ({ x: cx + x, y: cy + y })),
  };
}

/** A layout without labels, for a small badge of `size` px (the rating screen on a phone). */
export function compactLayout(size: number, count: number): BadgeLayout {
  // A little room for the glow, which may also spill past the box.
  const radius = Math.floor(size / 2) - 8;
  const centre = size / 2;
  return {
    width: size,
    height: size,
    cx: centre,
    cy: centre,
    radius,
    scale: radius * 0.8,
    labels: Array.from({ length: count }, () => ({ x: centre, y: centre })),
  };
}

/** The branch closest to a point given from the badge's centre: the one a finger takes. */
export function branchAt(count: number, x: number, y: number): number {
  const turn = Math.atan2(y, x) + Math.PI / 2;
  const step = (2 * Math.PI) / count;
  return ((Math.round(turn / step) % count) + count) % count;
}

/**
 * The rating a finger gives on a branch (#45): its distance along the branch over the radius of
 * a 10, by half points from 1 to 10. A finger a little to the side still moves along the branch.
 */
export function valueAt(scale: number, count: number, index: number, x: number, y: number) {
  const angle = branchAngle(index, count);
  const along = x * Math.cos(angle) + y * Math.sin(angle);
  const value = Math.round(((along / scale) * 10) / 0.5) * 0.5;
  return Math.min(10, Math.max(1, value));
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
