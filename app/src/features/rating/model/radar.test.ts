import { labelPoint, pointOn, polygonPoints, radius, ringPoints, type RadarFrame } from './radar';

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
