import { rayAngles, sparks } from './burst';

describe('sparks', () => {
  it('spreads them evenly around the card, every other one nearer', () => {
    const ring = sparks(4);
    expect(ring).toHaveLength(4);
    expect(ring[0].x).toBeCloseTo(200);
    expect(ring[0].y).toBeCloseTo(0);
    expect(ring[1].x).toBeCloseTo(0);
    expect(ring[1].y).toBeCloseTo(150);
    expect(ring[2].x).toBeCloseTo(-200);
  });

  it('makes every third one bigger', () => {
    expect(sparks(6).map((spark) => spark.size)).toEqual([12, 7, 7, 12, 7, 7]);
  });
});

describe('rayAngles', () => {
  it('spreads the bars over half a turn', () => {
    expect(rayAngles(12)).toEqual([0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165]);
  });
});
