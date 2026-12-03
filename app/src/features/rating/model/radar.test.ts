import {
  facets,
  labelPoint,
  nearestBranch,
  pointOn,
  polygonPoints,
  radius,
  ringPoints,
  tweenValues,
  type RadarFrame,
  valueOnBranch,
  walls,
} from './radar';

// A 240-point square with 20 of margin: center (120, 120), branches 100 long.
const frame: RadarFrame = { size: 240, margin: 20 };

describe('radar geometry', () => {
  test('the radius leaves the margin around the outer ring', () => {
    expect(radius(frame)).toBe(100);
  });

  test('branch 0 points up, and 10 reaches the tip', () => {
    expect(pointOn(frame, 6, 0, 10)).toEqual({ x: 120, y: 20 });
    expect(pointOn(frame, 6, 0, 5)).toEqual({ x: 120, y: 70 });
  });

  test('branches follow clockwise: with six, branch 3 points down', () => {
    expect(pointOn(frame, 6, 3, 10)).toEqual({ x: 120, y: 220 });
    // Branch 1 is up and to the right.
    const right = pointOn(frame, 6, 1, 10);
    expect(right.x).toBeCloseTo(206.6, 1);
    expect(right.y).toBe(70);
  });

  test('0 is the center', () => {
    expect(pointOn(frame, 6, 2, 0)).toEqual({ x: 120, y: 120 });
  });

  test('values outside 0..10 stay inside the chart', () => {
    expect(pointOn(frame, 6, 0, 14)).toEqual(pointOn(frame, 6, 0, 10));
    expect(pointOn(frame, 6, 0, -2)).toEqual(pointOn(frame, 6, 0, 0));
  });

  test('a missing value sits at the center', () => {
    const points = polygonPoints(frame, [10, null, undefined, 10]).split(' ');
    expect(points).toHaveLength(4);
    expect(points[1]).toBe('120,120');
    expect(points[2]).toBe('120,120');
    expect(points[0]).toBe('120,20');
  });

  test('a ring has one point per branch, all at the same level', () => {
    const points = ringPoints(frame, 6, 4).split(' ');
    expect(points).toHaveLength(6);
    expect(points[0]).toBe('120,80');
    expect(points[3]).toBe('120,160');
  });

  test('a label sits past the tip of its branch', () => {
    expect(labelPoint(frame, 6, 0)).toEqual({ x: 120, y: 9 });
    expect(labelPoint(frame, 6, 3)).toEqual({ x: 120, y: 231 });
  });
});

describe('dragging a tip', () => {
  // 220 points, 10 of margin: the center is at 110, a branch is 100 long.
  const frame = { size: 220, margin: 10 };

  test('the branch closest to the finger', () => {
    expect(nearestBranch(frame, 6, { x: 110, y: 20 })).toBe(0);
    expect(nearestBranch(frame, 6, { x: 200, y: 60 })).toBe(1);
    expect(nearestBranch(frame, 6, { x: 105, y: 210 })).toBe(3);
  });

  test('the value along the branch, by half points', () => {
    // Straight up, 72 points from the center: 7.2, rounded to 7.0.
    expect(valueOnBranch(frame, 6, 0, { x: 110, y: 38 })).toBe(7);
    // A little to the side still counts along the branch.
    expect(valueOnBranch(frame, 6, 0, { x: 125, y: 35 })).toBe(7.5);
  });

  test('never below 1 nor above 10', () => {
    expect(valueOnBranch(frame, 6, 0, { x: 110, y: 110 })).toBe(1);
    expect(valueOnBranch(frame, 6, 0, { x: 110, y: -40 })).toBe(10);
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

describe('the shape in relief', () => {
  // Four branches at 10: a diamond with its tips at the top, right, bottom and left.
  const diamond = [10, 10, 10, 10];

  it('cuts the shape into facets from the center, lit from the top left', () => {
    const faces = facets(frame, diamond);

    expect(faces.map((face) => face.points)).toEqual([
      '120,120 120,20 220,120',
      '120,120 220,120 120,220',
      '120,120 120,220 20,120',
      '120,120 20,120 120,20',
    ]);
    // Top left faces the light, bottom right turns away, the two others are in between.
    expect(faces.map((face) => face.light)).toEqual([0.5, 0, 0.5, 1]);
  });

  it('shows the side of the slab under the edges that face down only', () => {
    const sides = walls(frame, diamond, 6);

    expect(sides.map((side) => side.points)).toEqual([
      '220,120 120,220 120,226 220,126',
      '120,220 20,120 20,126 120,226',
    ]);
    // Darker than the top: half the light a facet facing the same way would get.
    expect(sides.map((side) => side.light)).toEqual([0, 0.25]);
  });

  it('puts a missing value at the center, like the flat shape', () => {
    expect(facets(frame, [10, null, 10, 10])[0]!.points).toBe('120,120 120,20 120,120');
  });
});
