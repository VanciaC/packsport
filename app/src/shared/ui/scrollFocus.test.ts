import { anchorScrollY, focusParams } from './scrollFocus';

describe('anchorScrollY (#232)', () => {
  it('brings the section to the top of the scroll view, with a margin', () => {
    // Scrolled 900 px down; the section shows 300 px above the scroll view's top (at -220).
    expect(anchorScrollY(900, -220, 80)).toBe(900 - 220 - 80 - 16);
    // Not scrolled; the section sits 600 px down the window.
    expect(anchorScrollY(0, 600, 80, 12)).toBe(508);
  });

  it('never goes above the top of the page', () => {
    expect(anchorScrollY(0, 90, 80)).toBe(0);
  });
});

describe('focusParams', () => {
  it('names the section, and changes at every tap', () => {
    expect(focusParams('friend-requests', 5)).toEqual({ focus: 'friend-requests', at: '5' });
    expect(focusParams(undefined, 6)).toEqual({ at: '6' });
  });
});
