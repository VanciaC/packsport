import { memberCount, nowInTeamText, takenInTeam } from './teams';

describe('takenInTeam', () => {
  it('holds the members and the invited players', () => {
    const taken = takenInTeam({
      members: [{ playerId: 'alice' }, { playerId: 'bob' }],
      invited: [{ playerId: 'zoe' }],
    });

    expect([...taken].sort()).toEqual(['alice', 'bob', 'zoe']);
  });

  it('is empty for an empty team', () => {
    expect(takenInTeam({}).size).toBe(0);
  });
});

describe('memberCount', () => {
  it('agrees with the count', () => {
    expect(memberCount(1)).toBe('1 membre');
    expect(memberCount(4)).toBe('4 membres');
  });
});

describe('nowInTeamText (#357)', () => {
  it('names the team joined', () => {
    expect(nowInTeamText('Les Bleus')).toEqual({
      title: 'Bienvenue dans l’équipe !',
      message:
        'Tu es maintenant dans l’équipe Les Bleus. Son effectif, ses matchs et ses défis sont sur sa page.',
    });
    expect(nowInTeamText(' ').message).toContain('l’équipe que tu as rejointe.');
  });
});
