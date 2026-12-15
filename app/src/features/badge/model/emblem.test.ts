import { BOX, feathers, ornaments, star, stars, viewBox } from './emblem';

describe('emblem (#316)', () => {
  it('adds something at each level from gold', () => {
    expect(ornaments('SILVER').coloured).toBe(false);
    expect(ornaments('GOLD')).toMatchObject({ coloured: true, feathers: 0 });
    expect(ornaments('PLATINUM')).toMatchObject({ feathers: 2, gems: false });
    expect(ornaments('DIAMOND')).toMatchObject({ feathers: 3, gems: true, stars: false });
    expect(ornaments('LEGEND')).toMatchObject({ feathers: 4, gems: true, stars: true });
  });

  it('gives a feat blades and stars, no wings nor gems', () => {
    expect(ornaments('MYTHIC')).toMatchObject({
      blades: true,
      stars: true,
      feathers: 0,
      gems: false,
    });
  });

  it('keeps the stars inside the box', () => {
    for (const tier of ['LEGEND', 'MYTHIC'] as const) {
      const box = viewBox(tier);
      for (const { x, y, r } of stars(tier === 'MYTHIC')) {
        expect(y - r).toBeGreaterThanOrEqual(box.y);
        expect(x + r).toBeLessThanOrEqual(box.x + BOX.width);
      }
      // And the foot of the crest with its shadow.
      expect(box.y + BOX.height).toBeGreaterThanOrEqual(116);
    }
  });

  it('draws as many feathers as asked, and stars with five points', () => {
    expect(feathers(3)).toHaveLength(3);
    expect(star(10).outline.match(/L/g)).toHaveLength(9);
    expect(star(10).lit.match(/Z/g)).toHaveLength(5);
  });
});
