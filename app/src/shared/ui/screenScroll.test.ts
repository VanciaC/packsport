import { sectionScroll } from './screenScroll';

const base = { viewport: 800, content: 2000, sectionTop: 300 };

describe('sectionScroll (#56)', () => {
  it('stays when the player has not scrolled past the tabs and the new section fills the window', () => {
    expect(sectionScroll({ ...base, y: 200, from: 1200, to: 1100 })).toBeNull();
  });

  it('goes back up to the tabs when the player had scrolled past them', () => {
    expect(sectionScroll({ ...base, y: 900, from: 1200, to: 1200 })).toBe(300);
  });

  it('goes up only as much as a short section needs', () => {
    // 2000 - 1200 + 400 = 1200 high: the window can go down to 400 at most.
    expect(sectionScroll({ ...base, y: 250, from: 1200, to: 400, sectionTop: 600 })).toBeNull();
    expect(sectionScroll({ ...base, y: 550, from: 1200, to: 400, sectionTop: 600 })).toBe(400);
  });

  it('stays at the top of the page', () => {
    expect(sectionScroll({ ...base, y: 0, from: 1200, to: 100 })).toBeNull();
  });
});
