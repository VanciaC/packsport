import { pageEntrance, pageMotion, RETURN_SCALE, RISING, SLIDE } from './pageMotion';

const TABS = ['/', '/matches', '/rate', '/card', '/social'];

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
