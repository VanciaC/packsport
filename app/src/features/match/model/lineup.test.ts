import { canTakeOut, editableSides, missingText, type LineupMatch } from './lineup';

const match: LineupMatch = {
  playersPerSide: 5,
  canEditLineup: ['B'],
  sideA: { referentId: null, players: [{ id: 'a1' }, { id: 'a2' }] },
  sideB: { referentId: 'b1', players: [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }, { id: 'b4' }] },
};

describe('editableSides', () => {
  it('is the sides the API lets the player edit', () => {
    expect(editableSides(match)).toEqual(['B']);
    expect(editableSides({})).toEqual([]);
  });
});

describe('canTakeOut', () => {
  it('lets the manager take out anyone of their side but its referent', () => {
    expect(canTakeOut(match, 'B', 'b2')).toBe(true);
    expect(canTakeOut(match, 'B', 'b1')).toBe(false);
  });

  it('never on a side the player does not manage', () => {
    expect(canTakeOut(match, 'A', 'a2')).toBe(false);
  });
});

describe('missingText', () => {
  it('counts the starters still missing', () => {
    expect(missingText(match, 'A')).toBe('Il manque 3 joueurs avant le coup d’envoi');
    expect(missingText(match, 'B')).toBe('Il manque 1 joueur avant le coup d’envoi');
  });

  it('is null once the starters are there', () => {
    const full = { ...match, sideA: { players: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `a${n}` })) } };
    expect(missingText(full, 'A')).toBeNull();
  });
});
