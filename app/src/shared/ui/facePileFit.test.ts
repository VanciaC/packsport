import { fittingFaces, pileWidth } from './facePileFit';

describe('pileWidth', () => {
  it('overlaps each face by a third of its size', () => {
    // 30 + 4 × 20
    expect(pileWidth(5, 30, false)).toBe(110);
  });

  it('keeps room for the "+n" when faces are left out', () => {
    expect(pileWidth(5, 30, true)).toBe(138);
  });
});

describe('fittingFaces', () => {
  it('shows up to max faces while the width is unknown', () => {
    expect(fittingFaces(7, 5, 30, undefined)).toBe(5);
    expect(fittingFaces(3, 5, 30, undefined)).toBe(3);
  });

  it('shows every face when they all fit', () => {
    expect(fittingFaces(5, 5, 30, 110)).toBe(5);
  });

  it('drops faces until the pile and its "+n" fit', () => {
    // 4 faces + "+2" = 30 + 60 + 28 = 118 > 100; 3 faces + "+3" = 30 + 40 + 28 = 98.
    expect(fittingFaces(6, 5, 30, 100)).toBe(3);
  });

  it('keeps one face however narrow the room', () => {
    expect(fittingFaces(6, 5, 30, 10)).toBe(1);
    expect(fittingFaces(0, 5, 30, 10)).toBe(0);
  });
});
