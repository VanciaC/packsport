/**
 * The API's limit for a team's name (Team.NAME_MAX_LENGTH): the same as a match side's, so a team
 * keeps its whole name in a match, and short enough to show in full everywhere.
 */
export const TEAM_NAME_MAX = 30;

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

/** #357: the window shown once the player joined a team: which one, and what its page holds. */
export function nowInTeamText(name: string | undefined): { title: string; message: string } {
  const team = name?.trim();
  return {
    title: 'Bienvenue dans l’équipe !',
    message: `Tu es maintenant dans l’équipe ${team || 'que tu as rejointe'}. Son effectif, ses matchs et ses défis sont sur sa page.`,
  };
}
