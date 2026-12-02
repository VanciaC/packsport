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
