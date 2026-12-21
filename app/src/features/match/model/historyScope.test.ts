import { ALL_SCOPE, inScope, myTeam, placeKey, placeOptions, teamOptions } from './historyScope';

const bleus = { teamId: 't1', name: 'Les Bleus' };
const rouges = { teamId: 't2', name: 'Les Rouges' };

const matches = [
  { id: 'm1', mySide: 'A' as const, sideA: bleus, sideB: {}, location: 'Le Five, Créteil' },
  { id: 'm2', mySide: 'B' as const, sideA: rouges, sideB: bleus, location: 'le five,  créteil' },
  { id: 'm3', mySide: 'A' as const, sideA: rouges, sideB: {}, location: 'Urban Soccer' },
  { id: 'm4', mySide: 'A' as const, sideA: {}, sideB: bleus, location: '' },
];

describe('historyScope (#193)', () => {
  it('finds the team I played for, by my side', () => {
    expect(myTeam(matches[1])).toEqual({ id: 't1', name: 'Les Bleus' });
    expect(myTeam(matches[3])).toBeNull();
    expect(myTeam({ mySide: 'A', sideA: { teamId: 't3' } })).toEqual({
      id: 't3',
      name: 'Équipe A',
    });
  });

  it('reads a place the same whatever its case or spaces', () => {
    expect(placeKey(' Le Five,  Créteil ')).toBe('le five, créteil');
    expect(placeKey(null)).toBe('');
  });

  it('offers my teams, the most played first, and the matches without one last', () => {
    expect(teamOptions(matches)).toEqual([
      { value: 'all', label: 'Toutes les équipes', detail: '4' },
      { value: 't1', label: 'Les Bleus', detail: '2' },
      { value: 't2', label: 'Les Rouges', detail: '1' },
      { value: 'none', label: 'Sans équipe', detail: '1' },
    ]);
  });

  it('offers each place once, as first written', () => {
    expect(placeOptions(matches)).toEqual([
      { value: 'all', label: 'Tous les lieux', detail: '4' },
      { value: 'le five, créteil', label: 'Le Five, Créteil', detail: '2' },
      { value: 'urban soccer', label: 'Urban Soccer', detail: '1' },
      { value: 'none', label: 'Sans lieu', detail: '1' },
    ]);
  });

  it('offers no filter when every match shares the same value', () => {
    expect(teamOptions([matches[0]])).toEqual([]);
    expect(placeOptions([matches[0], matches[1]])).toEqual([]);
  });

  it('keeps the matches of the team and the place chosen, together', () => {
    const kept = (scope: { team: string; place: string }) =>
      matches.filter((match) => inScope(match, scope)).map((match) => match.id);
    expect(kept(ALL_SCOPE)).toEqual(['m1', 'm2', 'm3', 'm4']);
    expect(kept({ team: 't1', place: 'all' })).toEqual(['m1', 'm2']);
    expect(kept({ team: 't1', place: 'le five, créteil' })).toEqual(['m1', 'm2']);
    expect(kept({ team: 't2', place: 'le five, créteil' })).toEqual([]);
    expect(kept({ team: 'none', place: 'none' })).toEqual(['m4']);
  });
});
