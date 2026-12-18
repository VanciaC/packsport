import { agree, type Sex } from '@/shared/grammar';

/** What the friends screen and the pickers need of a friend or a player found. */
export type FriendLike = { playerId?: string; displayName?: string; handle?: string };

export type FriendLists = {
  friends?: readonly FriendLike[];
  incoming?: readonly FriendLike[];
  outgoing?: readonly FriendLike[];
};

/** Where the player stands with someone (#86), from the lists the API gives. */
export type FriendStatus = 'FRIEND' | 'REQUESTED' | 'INCOMING' | 'NONE';

export function friendStatusOf(lists: FriendLists | undefined, playerId: string): FriendStatus {
  const has = (list?: readonly FriendLike[]) =>
    (list ?? []).some((friend) => friend.playerId === playerId);
  if (has(lists?.friends)) return 'FRIEND';
  if (has(lists?.incoming)) return 'INCOMING';
  if (has(lists?.outgoing)) return 'REQUESTED';
  return 'NONE';
}

/** "Élodie" → "elodie": accents and case do not count when looking for a name. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * The friends a picker offers (#86): not `excluded` (already in the team or the match, or
 * invited), matching `query` on the name or the handle, accents and case aside; every friend
 * for an empty query. By name.
 */
export function pickableFriends<T extends FriendLike>(
  friends: readonly T[],
  query: string,
  excluded: ReadonlySet<string> = new Set(),
): T[] {
  const wanted = fold(query.trim());
  return friends
    .filter((friend) => friend.playerId && !excluded.has(friend.playerId))
    .filter(
      (friend) =>
        wanted === '' ||
        fold(friend.displayName ?? '').includes(wanted) ||
        fold(friend.handle ?? '').includes(wanted),
    )
    .sort((a, b) => (a.displayName ?? '').localeCompare(b.displayName ?? '', 'fr'));
}

/**
 * #357: the window shown when two players just became friends: who, and what it opens up. A
 * friend can be put straight into a match or a team, without an invitation to accept.
 */
export function nowFriendsText(
  name: string | undefined,
  sex?: Sex,
): { title: string; message: string } {
  const who = name?.trim() || agree(sex, 'ce joueur', 'cette joueuse');
  return {
    title: agree(sex, 'Nouvel ami !', 'Nouvelle amie !'),
    message: `Vous êtes maintenant amis avec ${who}. Tu peux l’ajouter directement à tes matchs et à tes équipes, et suivre sa carte.`,
  };
}

/**
 * #358: how a suggested player was met, short enough for one line on a phone: "3 matchs
 * ensemble", "Affrontée 2 fois", or both counted ("9 avec toi · 13 contre"). Agrees with the
 * player's sex.
 */
export function metText(met: { together?: number; against?: number; sex?: Sex }): string {
  const together = met.together ?? 0;
  const against = met.against ?? 0;
  if (together > 0 && against > 0) return `${together} avec toi · ${against} contre`;
  if (together > 0) return `${together} ${together > 1 ? 'matchs' : 'match'} ensemble`;
  return `${agree(met.sex, 'Affronté', 'Affrontée')} ${against} fois`;
}
