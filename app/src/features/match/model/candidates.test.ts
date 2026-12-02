import { sideCandidates } from './candidates';

const zoe = { playerId: 'zoe', displayName: 'Zoé', handle: 'Zoé#K7Q' };
const me = { playerId: 'me', displayName: 'Alice', handle: 'Alice#AAA' };
const tonton = { playerId: 'tonton', displayName: 'Tonton', handle: 'Tonton', guest: true };
const karim = { playerId: 'karim', displayName: 'Karim', handle: 'Karim#X2P' };

describe('sideCandidates', () => {
  it('offers my friends, then my teammates with their team, guests included', () => {
    const offered = sideCandidates(
      [zoe],
      [{ name: 'Les Bleus', members: [me, zoe, tonton, karim] }],
      new Set(['me']),
    );

    expect(offered.map((person) => [person.playerId, person.from, person.guest])).toEqual([
      ['zoe', 'Ami', false],
      ['tonton', 'Les Bleus', true],
      ['karim', 'Les Bleus', false],
    ]);
  });

  it('offers someone in two teams once, with the first team', () => {
    const offered = sideCandidates(
      [],
      [
        { name: 'Les Bleus', members: [tonton] },
        { name: 'FC Boulot', members: [tonton] },
      ],
      new Set(),
    );

    expect(offered).toHaveLength(1);
    expect(offered[0].from).toBe('Les Bleus');
  });

  it('leaves out the ones already on a side', () => {
    expect(
      sideCandidates([zoe], [{ name: 'Les Bleus', members: [tonton] }], new Set(['zoe', 'tonton'])),
    ).toEqual([]);
  });
});
