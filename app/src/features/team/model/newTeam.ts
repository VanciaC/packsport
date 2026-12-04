/**
 * Who a new team will invite (US-07, #86), gathered before it exists: friends picked by id,
 * players by full handle (US-60), and guests by name who join at once (US-52). Pure, so the
 * page only shows it and sends it.
 */
export type Invitee =
  | { kind: 'friend'; playerId: string; name: string; photoUrl?: string }
  | { kind: 'handle'; handle: string }
  | { kind: 'guest'; name: string };

/** One key per invitee: a friend by id, a handle and a guest name case and accents aside. */
export function inviteeKey(invitee: Invitee): string {
  switch (invitee.kind) {
    case 'friend':
      return `friend:${invitee.playerId}`;
    case 'handle':
      return `handle:${fold(invitee.handle)}`;
    case 'guest':
      return `guest:${fold(invitee.name)}`;
  }
}

/** The list with this invitee added at the end, unless they are in it already or blank. */
export function addInvitee(list: readonly Invitee[], invitee: Invitee): Invitee[] {
  const text =
    invitee.kind === 'handle' ? invitee.handle : invitee.kind === 'guest' ? invitee.name : 'x';
  if (!text.trim()) return [...list];
  const trimmed: Invitee =
    invitee.kind === 'handle'
      ? { ...invitee, handle: invitee.handle.trim() }
      : invitee.kind === 'guest'
        ? { ...invitee, name: invitee.name.trim().replace(/\s+/g, ' ') }
        : invitee;
  const key = inviteeKey(trimmed);
  return list.some((other) => inviteeKey(other) === key) ? [...list] : [...list, trimmed];
}

export function removeInvitee(list: readonly Invitee[], key: string): Invitee[] {
  return list.filter((invitee) => inviteeKey(invitee) !== key);
}

/** The friends already picked, left out of the friend picker. */
export function pickedFriendIds(list: readonly Invitee[]): Set<string> {
  return new Set(list.flatMap((invitee) => (invitee.kind === 'friend' ? [invitee.playerId] : [])));
}

/** The name a row shows, and the line under it. */
export function inviteeLabel(invitee: Invitee): { name: string; detail: string } {
  switch (invitee.kind) {
    case 'friend':
      return { name: invitee.name, detail: 'Ami · recevra une invitation' };
    case 'handle':
      return { name: invitee.handle, detail: 'Recevra une invitation' };
    case 'guest':
      return { name: invitee.name, detail: 'Sans l’app · rejoint l’équipe tout de suite' };
  }
}

/** "Créer l'équipe et inviter 3 joueurs": what the button will do. */
export function createLabel(list: readonly Invitee[]): string {
  const invited = list.filter((invitee) => invitee.kind !== 'guest').length;
  const guests = list.length - invited;
  const parts = [
    invited > 0 ? `inviter ${invited} joueur${invited > 1 ? 's' : ''}` : null,
    guests > 0 ? `ajouter ${guests} invité${guests > 1 ? 's' : ''}` : null,
  ].filter(Boolean);
  return parts.length === 0 ? 'Créer l’équipe' : `Créer l’équipe et ${parts.join(', ')}`;
}

function fold(text: string): string {
  return text.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
