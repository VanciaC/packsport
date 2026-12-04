import { invitableTeams } from './inviteFriend';

describe('invitableTeams', () => {
  const teams = [
    { id: 'played', myRole: 'MEMBER' as const, members: [], invited: [] },
    { id: 'in', myRole: 'CAPTAIN' as const, members: [{ playerId: 'f' }], invited: [] },
    { id: 'waiting', myRole: 'MANAGER' as const, members: [], invited: [{ playerId: 'f' }] },
    { id: 'free', myRole: 'CAPTAIN' as const, members: [{ playerId: 'x' }], invited: [] },
  ];

  it('keeps the teams I captain or manage, with where the friend stands', () => {
    expect(invitableTeams(teams, 'f').map(({ team, status }) => [team.id, status])).toEqual([
      ['in', 'MEMBER'],
      ['waiting', 'INVITED'],
      ['free', 'INVITABLE'],
    ]);
  });

  it('is empty when I run no team', () => {
    expect(invitableTeams([teams[0]], 'f')).toEqual([]);
  });
});
