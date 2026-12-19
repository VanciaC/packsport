import { showsTip } from './tips';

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
