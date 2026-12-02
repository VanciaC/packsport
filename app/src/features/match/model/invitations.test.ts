import { freeSpots, spotsText, takenInMatch } from './invitations';

const match = {
  maxPlayersPerSide: 7,
  sideA: { players: [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }, { id: 'a4' }, { id: 'a5' }] },
  sideB: {
    players: [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }, { id: 'b4' }, { id: 'b5' }],
    invited: [{ id: 'zoe' }, { id: 'hugo' }],
  },
};

describe('freeSpots', () => {
  it('counts the pending invitations as taken', () => {
    expect(freeSpots(match, 'A')).toBe(2);
    expect(freeSpots(match, 'B')).toBe(0);
  });
});

describe('takenInMatch', () => {
  it('holds the players and the invited ones of both sides', () => {
    const taken = takenInMatch(match);

    expect(taken.has('a1')).toBe(true);
    expect(taken.has('zoe')).toBe(true);
    expect(taken.size).toBe(12);
  });
});

describe('spotsText', () => {
  it('agrees with the count', () => {
    expect(spotsText(0)).toBe('Complet');
    expect(spotsText(1)).toBe('1 place libre');
    expect(spotsText(3)).toBe('3 places libres');
  });
});
