import {
  pageEntrance,
  pageMotion,
  RETURN_SCALE,
  RISING,
  SECTION_SLIDE,
  SLIDE,
  swipeTab,
  tabOf,
} from './pageMotion';

const TABS = ['/', '/matches', '/rate', '/card', '/social'];
const PARENTS = { '/match': '/matches', '/card-history': '/card', '/team': '/social' };

describe('pageEntrance', () => {
  it('slides a tab in from the side of the tab pressed', () => {
    expect(pageEntrance('/', '/card', TABS, 'x')).toEqual({ x: SLIDE, y: 0, scale: 1 });
    expect(pageEntrance('/card', '/matches', TABS, 'x')).toEqual({ x: -SLIDE, y: 0, scale: 1 });
  });

  it('slides along the column of a sidebar', () => {
    expect(pageEntrance('/', '/card', TABS, 'y')).toEqual({ x: 0, y: SLIDE, scale: 1 });
    expect(pageEntrance('/card', '/', TABS, 'y')).toEqual({ x: 0, y: -SLIDE, scale: 1 });
  });

  it('raises and grows a page opened from another one', () => {
    expect(pageEntrance('/card', '/card-history', TABS, 'x')).toEqual(RISING);
    expect(pageEntrance('/match', '/match-card', TABS, 'x')).toEqual(RISING);
  });

  it('fades and slightly zooms a tab you come back to from one of its pages', () => {
    expect(pageEntrance('/card-history', '/card', TABS, 'x')).toEqual({
      x: 0,
      y: 0,
      scale: RETURN_SCALE,
    });
  });

  it('raises the first page shown', () => {
    expect(pageEntrance(null, '/', TABS, 'x')).toEqual(RISING);
  });

  it('fades and slightly zooms the same tab shown again', () => {
    expect(pageEntrance('/card', '/card', TABS, 'x')).toEqual({ x: 0, y: 0, scale: RETURN_SCALE });
  });
});

describe('pageMotion', () => {
  it('remembers the page each one comes from', () => {
    const motion = pageMotion(TABS, 'x');
    expect(motion.arrive('/')).toEqual(RISING);
    expect(motion.arrive('/social')).toEqual({ x: SLIDE, y: 0, scale: 1 });
    expect(motion.arrive('/matches')).toEqual({ x: -SLIDE, y: 0, scale: 1 });
  });
});

describe('pages under a tab (#289)', () => {
  it('finds the tab of a page, itself for a tab', () => {
    expect(tabOf('/card', TABS, PARENTS)).toBe('/card');
    expect(tabOf('/match', TABS, PARENTS)).toBe('/matches');
    expect(tabOf('/profile', TABS, PARENTS)).toBeNull();
  });

  it('slides a tab in from its side when coming from a page under another tab', () => {
    expect(pageEntrance('/match', '/card', TABS, 'x', PARENTS)).toEqual({
      x: SLIDE,
      y: 0,
      scale: 1,
    });
    expect(pageEntrance('/team', '/card', TABS, 'x', PARENTS)).toEqual({
      x: -SLIDE,
      y: 0,
      scale: 1,
    });
  });

  it('still fades back into the tab a page belongs to, and raises a page opened from a tab', () => {
    expect(pageEntrance('/card-history', '/card', TABS, 'x', PARENTS)).toEqual({
      x: 0,
      y: 0,
      scale: RETURN_SCALE,
    });
    expect(pageEntrance('/matches', '/match', TABS, 'x', PARENTS)).toEqual(RISING);
  });
});

describe('swipeTab', () => {
  it('leads to the next tab when the fingers go left, the previous when they go right', () => {
    expect(swipeTab('/matches', 1, TABS)).toBe('/rate');
    expect(swipeTab('/matches', -1, TABS)).toBe('/');
  });

  it('starts from the tab a page belongs to', () => {
    expect(swipeTab('/match', 1, TABS, PARENTS)).toBe('/rate');
    expect(swipeTab('/team', -1, TABS, PARENTS)).toBe('/card');
  });

  it('goes nowhere past either end or off the tabs', () => {
    expect(swipeTab('/', -1, TABS)).toBeNull();
    expect(swipeTab('/social', 1, TABS)).toBeNull();
    expect(swipeTab('/profile', 1, TABS, PARENTS)).toBeNull();
  });
});

describe('sections of one page (#56)', () => {
  const PACK = ['/card', '/card-history', '/badges'];

  it('slides sideways from the side of the section, on a phone and a desktop', () => {
    expect(pageEntrance('/card', '/badges', TABS, 'y', PARENTS, [PACK])).toEqual({
      x: SECTION_SLIDE,
      y: 0,
      scale: 1,
      section: true,
    });
    expect(pageEntrance('/badges', '/card-history', TABS, 'x', PARENTS, [PACK])).toEqual({
      x: -SECTION_SLIDE,
      y: 0,
      scale: 1,
      section: true,
    });
  });

  it('keeps the usual entrance from outside the sections', () => {
    expect(pageEntrance('/', '/card', TABS, 'x', PARENTS, [PACK])).toEqual({
      x: SLIDE,
      y: 0,
      scale: 1,
    });
  });
});
