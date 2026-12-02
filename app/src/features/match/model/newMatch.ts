import type { Sex } from '@/shared/grammar';

/**
 * The "Nouveau match" form (US-13, US-14, #32 #33), without React: what the player fills in,
 * the rules the API applies (checked first, in the player's words), and the request body.
 */

/** A player picked by id: a friend, a teammate, someone found by full handle, or a team's guest. */
export type PickedPlayer = {
  id: string;
  displayName: string;
  photoUrl?: string | null;
  /** #183: for grammatical agreement ("5 joueuses"); missing in drafts saved before. */
  sex?: Sex;
  /** A guest of one of my teams (US-52), picked again rather than created twice. */
  guest?: boolean;
};

export type SideDraft = { players: PickedPlayer[]; guests: string[] };

export type NewMatchForm = {
  /** "JJ/MM/AAAA", as typed. */
  date: string;
  /** "HH:MM", as typed. */
  time: string;
  /** Free text until the centers exist (US-13). */
  location: string;
  playersPerSide: number;
  sideA: SideDraft;
  sideB: SideDraft;
};

/** The API's limit (Match.LOCATION_MAX_LENGTH). */
export const LOCATION_MAX = 100;

/** "JJ/MM/AAAA" of a day, in the player's time zone. */
export function formatDay(day: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(day.getDate())}/${two(day.getMonth() + 1)}/${day.getFullYear()}`;
}

/**
 * The instant the match was played, from the typed date and time in the player's time zone;
 * null if either can't be read or the day does not exist (31/02).
 */
export function playedAt(date: string, time: string): Date | null {
  const day = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(date);
  const hour = /^\s*(\d{1,2})[:h](\d{2})\s*$/.exec(time);
  if (!day || !hour) return null;
  const [d, m, y] = [Number(day[1]), Number(day[2]), Number(day[3])];
  const [h, min] = [Number(hour[1]), Number(hour[2])];
  if (h > 23 || min > 59) return null;
  const at = new Date(y, m - 1, d, h, min);
  // new Date(2026, 1, 31) rolls over to March: a day that does not exist.
  if (at.getFullYear() !== y || at.getMonth() !== m - 1 || at.getDate() !== d) return null;
  return at;
}

/** How many players a side has, guests included (US-14). */
export function sideSize(side: SideDraft): number {
  return side.players.length + side.guests.length;
}

/**
 * Why the match can't be created yet, or null: a date and time, at least the format's number
 * of players on each side and at most that plus the substitutes, no player on both sides, and
 * a match already played (its score comes next).
 */
export function newMatchProblem(
  form: NewMatchForm,
  maxSubstitutes: number,
  now: Date = new Date(),
): string | null {
  const at = playedAt(form.date, form.time);
  if (!at) return 'Indique la date (JJ/MM/AAAA) et l’heure (HH:MM) du match.';
  if (at.getTime() > now.getTime())
    return 'Le match doit déjà avoir eu lieu : on saisit le score après.';
  if (form.location.trim().length > LOCATION_MAX) {
    return `Le lieu fait ${LOCATION_MAX} caractères maximum.`;
  }
  const max = form.playersPerSide + maxSubstitutes;
  for (const [label, side] of [
    ['Équipe A', form.sideA],
    ['Équipe B', form.sideB],
  ] as const) {
    const size = sideSize(side);
    if (size < form.playersPerSide) {
      return `${label} : ${form.playersPerSide} joueurs minimum (${size} pour l’instant).`;
    }
    if (size > max) return `${label} : ${max} joueurs maximum, remplaçants compris.`;
  }
  const inA = new Set(form.sideA.players.map((player) => player.id));
  if (form.sideB.players.some((player) => inA.has(player.id))) {
    return 'Un joueur ne peut pas jouer dans les deux équipes.';
  }
  return null;
}

/** The body of POST /api/matches. Call only once `newMatchProblem` is null. */
export function newMatchRequest(form: NewMatchForm, sportCode: string) {
  const side = (draft: SideDraft) => ({
    playerIds: draft.players.map((player) => player.id),
    guestNames: draft.guests.map((name) => name.trim()).filter(Boolean),
  });
  return {
    sportCode,
    playedAt: playedAt(form.date, form.time)!.toISOString(),
    location: form.location.trim() || undefined,
    playersPerSide: form.playersPerSide,
    sideA: side(form.sideA),
    sideB: side(form.sideB),
  };
}

/** A side with this player added, unless they are already in it. */
export function withPlayer(side: SideDraft, player: PickedPlayer): SideDraft {
  if (side.players.some((picked) => picked.id === player.id)) return side;
  return { ...side, players: [...side.players, player] };
}

/** A side with a guest added by name; blank names are ignored. */
export function withGuest(side: SideDraft, name: string): SideDraft {
  const trimmed = name.trim();
  return trimmed ? { ...side, guests: [...side.guests, trimmed] } : side;
}
