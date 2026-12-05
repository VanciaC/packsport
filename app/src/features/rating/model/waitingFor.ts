/**
 * Who rating still waits for (#244): it closes as soon as every player of the match has rated or
 * skipped each teammate and rated their own side; otherwise at the end of the 72 hours. The app
 * says who is left, so the others can nudge them. Pure, without React.
 */
import { agreeAll, type Sex } from '@/shared/grammar';

export type WaitingPlayer = {
  playerId?: string;
  displayName?: string;
  photoUrl?: string;
  sex?: Sex;
};

export type Waiting = {
  /** The logged-in player has not finished either. */
  meToo: boolean;
  /** The other players not finished, in the API's order (by name). */
  others: WaitingPlayer[];
};

export function waiting<T extends WaitingPlayer>(
  stillRating: readonly T[],
  myId: string | undefined,
): { meToo: boolean; others: T[] } {
  return {
    meToo: myId !== undefined && stillRating.some((player) => player.playerId === myId),
    others: stillRating.filter((player) => player.playerId !== myId),
  };
}

/** "Bob, Chloé et Max", or "Bob, Chloé, Max et 2 autres" past three names. */
export function namesText(players: readonly WaitingPlayer[], max = 3): string {
  const names = players.map((player) => player.displayName?.trim() || '?');
  if (names.length <= max) {
    return names.length <= 1
      ? (names[0] ?? '')
      : `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`;
  }
  const rest = names.length - max;
  return `${names.slice(0, max).join(', ')} et ${rest} autre${rest > 1 ? 's' : ''}`;
}

/** "2 joueurs", "1 joueuse": the others left, agreed with them. */
export function playersLeftText(others: readonly WaitingPlayer[]): string {
  const sexes = others.map((player) => player.sex);
  return others.length > 1
    ? `${others.length} ${agreeAll(sexes, 'joueurs', 'joueuses')}`
    : `${others.length} ${agreeAll(sexes, 'joueur', 'joueuse')}`;
}

/**
 * The title of the banner, or null once nobody is left (rating is then closed). One other player
 * is named; more are counted, their names follow under the title.
 */
export function waitingTitle({ meToo, others }: Waiting): string | null {
  if (others.length === 0) return meToo ? 'Il ne manque plus que toi' : null;
  const who = others.length === 1 ? namesText(others) : playersLeftText(others);
  return meToo ? `Encore toi et ${who}` : `Plus que ${who} à finir`;
}
