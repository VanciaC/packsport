import { showsTip, tourSteps } from './tips';

describe('tourSteps', () => {
  it('ends on the notifications only where they can be turned on (#405)', () => {
    expect(tourSteps(true).map((step) => step.offersPush === true)).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]);
    expect(tourSteps(false).some((step) => step.offersPush)).toBe(false);
  });
});

describe('showsTip', () => {
  it('shows a tip not seen yet', () => {
    expect(showsTip('CARD', [])).toBe(true);
  });

  it('never shows a tip again once seen', () => {
    expect(showsTip('CARD', ['CARD'])).toBe(false);
  });

  it('shows nothing while the player is loading', () => {
    expect(showsTip('CARD', undefined)).toBe(false);
  });

  it('waits for the tip before it on the same screen', () => {
    expect(showsTip('RADAR', [], 'CARD')).toBe(false);
    expect(showsTip('RADAR', ['CARD'], 'CARD')).toBe(true);
  });

  it('screen tips wait for the welcome tour', () => {
    expect(showsTip('RATE', [], 'WELCOME')).toBe(false);
    expect(showsTip('RATE', ['WELCOME'], 'WELCOME')).toBe(true);
  });
});
