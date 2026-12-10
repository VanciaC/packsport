import { isSideways, swipeStep } from './useSwipe';

describe('isSideways', () => {
  it('waits for the fingers to go far enough', () => {
    expect(isSideways(20, 0)).toBe(false);
    expect(isSideways(30, 0)).toBe(true);
    expect(isSideways(-30, 0)).toBe(true);
  });

  it('leaves a crooked scroll to the page', () => {
    expect(isSideways(40, 30)).toBe(false);
    expect(isSideways(40, 19)).toBe(true);
  });
});

describe('swipeStep', () => {
  it('goes to the next one when the fingers go left, like turning a page', () => {
    expect(swipeStep(-80)).toBe(1);
  });

  it('goes back when they go right', () => {
    expect(swipeStep(80)).toBe(-1);
  });

  it('changes nothing when the swipe stopped short', () => {
    expect(swipeStep(-50)).toBe(0);
    expect(swipeStep(50)).toBe(0);
  });
});
