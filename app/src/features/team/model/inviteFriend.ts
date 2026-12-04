import { manages, type TeamRole } from './teamPage';

/** Where a friend stands in a team I run: in it, invited, or to invite. */
export type FriendStatus = 'MEMBER' | 'INVITED' | 'INVITABLE';

type TeamLike = {
  myRole?: TeamRole;
  members?: { playerId?: string }[];
  invited?: { playerId?: string }[];
};

/**
 * The teams I may invite a friend into (captain or manager, US-08), each with where the friend
 * stands in it; empty when I run none.
 */
export function invitableTeams<T extends TeamLike>(
  teams: readonly T[],
  friendId: string,
): { team: T; status: FriendStatus }[] {
  return teams
    .filter((team) => manages(team.myRole))
    .map((team) => ({ team, status: statusIn(team, friendId) }));
}

function statusIn(team: TeamLike, friendId: string): FriendStatus {
  if ((team.members ?? []).some((member) => member.playerId === friendId)) return 'MEMBER';
  if ((team.invited ?? []).some((invited) => invited.playerId === friendId)) return 'INVITED';
  return 'INVITABLE';
}
