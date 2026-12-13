import { pageEntrance, pageMotion, RISE, SLIDE } from './pageMotion';

const TABS = ['/', '/matches', '/rate', '/card', '/social'];

describe('pageEntrance', () => {
  it('slides a tab in from the side of the tab pressed', () => {
    expect(pageEntrance('/', '/card', TABS, 'x')).toEqual({ x: SLIDE, y: 0 });
    expect(pageEntrance('/card', '/matches', TABS, 'x')).toEqual({ x: -SLIDE, y: 0 });
  });

  it('slides along the column of a sidebar', () => {
    expect(pageEntrance('/', '/card', TABS, 'y')).toEqual({ x: 0, y: SLIDE });
    expect(pageEntrance('/card', '/', TABS, 'y')).toEqual({ x: 0, y: -SLIDE });
  });

  it('raises a page opened from another one', () => {
    expect(pageEntrance('/card', '/card-history', TABS, 'x')).toEqual({ x: 0, y: RISE });
    expect(pageEntrance('/match', '/match-card', TABS, 'x')).toEqual({ x: 0, y: RISE });
  });

  it('only fades in a tab you come back to from one of its pages', () => {
    expect(pageEntrance('/card-history', '/card', TABS, 'x')).toEqual({ x: 0, y: 0 });
  });

  it('raises the first page shown', () => {
    expect(pageEntrance(null, '/', TABS, 'x')).toEqual({ x: 0, y: RISE });
  });

  it('only fades in the same tab shown again', () => {
    expect(pageEntrance('/card', '/card', TABS, 'x')).toEqual({ x: 0, y: 0 });
  });
});

describe('pageMotion', () => {
  it('remembers the page each one comes from', () => {
    const motion = pageMotion(TABS, 'x');
    expect(motion.arrive('/')).toEqual({ x: 0, y: RISE });
    expect(motion.arrive('/social')).toEqual({ x: SLIDE, y: 0 });
    expect(motion.arrive('/matches')).toEqual({ x: -SLIDE, y: 0 });
  });
});
