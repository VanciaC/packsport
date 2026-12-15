import { hiddenSides, nextStop } from './sideScrollFit';

describe('a row that scrolls sideways', () => {
  it('says which sides hide something', () => {
    expect(hiddenSides({ x: 0, view: 300, content: 500 })).toEqual({ left: false, right: true });
    expect(hiddenSides({ x: 80, view: 300, content: 500 })).toEqual({ left: true, right: true });
    expect(hiddenSides({ x: 199, view: 300, content: 500 })).toEqual({ left: true, right: false });
  });

  it('hints at nothing when all is in sight, or before it is measured', () => {
    expect(hiddenSides({ x: 0, view: 300, content: 301 })).toEqual({ left: false, right: false });
    expect(hiddenSides({ x: 0, view: 0, content: 500 })).toEqual({ left: false, right: false });
  });

  it('goes most of a view further, never past the ends', () => {
    expect(nextStop({ x: 0, view: 100, content: 500 }, 'right')).toBe(70);
    expect(nextStop({ x: 380, view: 100, content: 500 }, 'right')).toBe(400);
    expect(nextStop({ x: 30, view: 100, content: 500 }, 'left')).toBe(0);
  });
});
