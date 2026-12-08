import type { PickedPlayer } from './newMatch';

/**
 * Who is put in a match at once, and who is asked first (#269), without React. The API registers
 * the creator, their friends, the members of the team a side was filled with, and guests (they
 * have no account to answer with); any other player of the app gets "As-tu joué ce match ?" and
 * joins only if they accept, within two days. The form shows it before the match is recorded.
 */

/** How long an invited player has to answer (MatchInvitation.ANSWER_DELAY). */
export const ANSWER_DAYS = 2;

export type Registration = {
  /** The logged-in player, who records the match. */
  meId: string | undefined;
  /** The ids of their friends. */
  friendIds: ReadonlySet<string>;
  /** The members of the team the side was filled with; empty for a side composed by hand. */
  teamMemberIds: ReadonlySet<string>;
};

/** The player will be asked whether they played, rather than put in the match. */
export function needsInvitation(
  player: PickedPlayer,
  { meId, friendIds, teamMemberIds }: Registration,
): boolean {
  if (player.guest || player.id === meId) return false;
  return !friendIds.has(player.id) && !teamMemberIds.has(player.id);
}

/** "Hugo recevra une invitation", "Hugo et Léa recevront une invitation". */
export function invitationText(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  const who =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`;
  const verb = names.length === 1 ? 'recevra' : 'recevront';
  return `${who} ${verb} une invitation « As-tu joué ce match ? » et ${
    names.length === 1 ? 'n’entrera' : 'n’entreront'
  } dans le match qu’en l’acceptant, sous ${ANSWER_DAYS} jours. Tes amis, eux, sont inscrits directement.`;
}
