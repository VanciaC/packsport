/** The part of a team the pickers read. */
export type TeamLike = {
  members?: readonly { playerId?: string }[];
  invited?: readonly { playerId?: string }[];
};

/** Who cannot be invited into a team (#86): its members and the friends already invited. */
export function takenInTeam(team: TeamLike): Set<string> {
  return new Set(
    [...(team.members ?? []), ...(team.invited ?? [])]
      .map((player) => player.playerId)
      .filter((id): id is string => Boolean(id)),
  );
}

/** "3 membres", "1 membre". */
export function memberCount(count: number): string {
  return `${count} membre${count > 1 ? 's' : ''}`;
}
