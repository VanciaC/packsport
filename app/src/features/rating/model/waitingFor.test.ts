import { playersLeftText, waitingTitle } from './waitingFor';

describe('waitingTitle', () => {
  it('counts the others, never names them', () => {
    expect(waitingTitle(2, true)).toBe('Encore 2 joueurs à finir');
    expect(waitingTitle(1, true)).toBe('Encore 1 joueur à finir');
    expect(waitingTitle(3, false)).toBe('Encore toi et 3 joueurs');
  });

  it('points at the player when only they are left, and says nothing once all are done', () => {
    expect(waitingTitle(0, false)).toBe('Il ne manque plus que toi');
    expect(waitingTitle(0, true)).toBeNull();
  });
});

describe('playersLeftText', () => {
  it('agrees with the number', () => {
    expect(playersLeftText(1)).toBe('1 joueur');
    expect(playersLeftText(9)).toBe('9 joueurs');
  });
});
