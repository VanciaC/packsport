import {
  branchAt,
  compactLayout,
  tweenValues,
  valueAt,
  badgeLayout,
  branchAngle,
  LABEL,
  LABEL_GROWTH,
} from './radarBadge';

/** The distance from the centre to the nearest point of a box. */
function nearest(x: number, y: number, w: number, h: number) {
  const dx = Math.max(Math.abs(x) - w / 2, 0);
  const dy = Math.max(Math.abs(y) - h / 2, 0);
  return Math.hypot(dx, dy);
}

describe('badgeLayout (#367)', () => {
  const grown = { w: LABEL.width * LABEL_GROWTH, h: LABEL.height * LABEL_GROWTH };

  it.each([300, 320, 360, 420, 520, 700])(
    'at %i px, a grown label never touches the badge nor leaves the width',
    (width) => {
      const layout = badgeLayout(width, 6);
      layout.labels.forEach(({ x, y }) => {
        // The hexagon lies inside the circle of its corners.
        expect(nearest(x - layout.cx, y - layout.cy, grown.w, grown.h)).toBeGreaterThan(
          layout.radius,
        );
        expect(x - grown.w / 2).toBeGreaterThanOrEqual(0);
        expect(x + grown.w / 2).toBeLessThanOrEqual(width);
        expect(y - grown.h / 2).toBeGreaterThanOrEqual(0);
        expect(y + grown.h / 2).toBeLessThanOrEqual(layout.height);
      });
    },
  );

  it('as large as the width allows, up to the cap', () => {
    expect(badgeLayout(320, 6).radius).toBeLessThan(badgeLayout(420, 6).radius);
    expect(badgeLayout(1200, 6).radius).toBe(132);
    expect(badgeLayout(1200, 6, 110).radius).toBe(110);
  });

  it('the first branch points up', () => {
    expect(Math.cos(branchAngle(0, 6))).toBeCloseTo(0);
    expect(Math.sin(branchAngle(0, 6))).toBeCloseTo(-1);
  });
});

describe('dragging a tip (#45)', () => {
  it('takes the branch closest to the finger', () => {
    expect(branchAt(6, 0, -50)).toBe(0); // straight up
    expect(branchAt(6, 40, -20)).toBe(1); // up right
    expect(branchAt(6, 0, 50)).toBe(3); // straight down
    expect(branchAt(6, -40, -24)).toBe(5); // up left, not -1
  });

  it('gives a value by half points from 1 to 10 along the branch', () => {
    expect(valueAt(100, 6, 0, 0, -50)).toBe(5);
    expect(valueAt(100, 6, 0, 8, -73)).toBe(7.5); // a little to the side
    expect(valueAt(100, 6, 0, 0, -400)).toBe(10);
    expect(valueAt(100, 6, 0, 0, 30)).toBe(1); // behind the centre
  });

  it('lays a small badge out without labels', () => {
    const layout = compactLayout(116, 6);
    expect(layout).toMatchObject({ width: 116, height: 116, cx: 58, cy: 58, radius: 50 });
  });
});

describe('tweenValues', () => {
  it('grows from the center to the values', () => {
    expect(tweenValues([], [4, 8], 0)).toEqual([0, 0]);
    expect(tweenValues([], [4, 8], 0.5)).toEqual([2, 4]);
    expect(tweenValues([], [4, 8], 1)).toEqual([4, 8]);
  });

  it('glides from the old values to the new ones', () => {
    expect(tweenValues([6, 2], [4, 8], 0.5)).toEqual([5, 5]);
  });

  it('overshoots with a spring, but never past the center', () => {
    expect(tweenValues([0], [5], 1.1)[0]).toBeCloseTo(5.5);
    expect(tweenValues([9], [1], 1.2)[0]).toBe(0);
  });

  it('shrinks a value that became unknown to the center, then leaves it missing', () => {
    expect(tweenValues([6], [null], 0.5)).toEqual([3]);
    expect(tweenValues([6], [null], 1)).toEqual([null]);
  });
});
