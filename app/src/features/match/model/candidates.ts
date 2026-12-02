import type { Sex } from '@/shared/grammar';

/** A friend, or a member of one of my teams, as the API gives them. */
type PersonIn = {
  playerId?: string;
  displayName?: string;
  handle?: string;
  photoUrl?: string | null;
  sex?: Sex;
  guest?: boolean;
};

type TeamIn = { name?: string; members?: readonly PersonIn[] };

/** Someone "Enregistrer un match" offers for a side. */
export type Candidate = {
  playerId: string;
  displayName: string;
  /** The handle; a guest's is just their name. */
  handle?: string;
  photoUrl?: string | null;
  sex?: Sex;
  /** Someone without the app, added to a team by its captain (US-52). */
  guest: boolean;
  /** Why they are offered: "Ami", or the team they share with me. */
  from: string;
};

/**
 * The people "Enregistrer un match" offers for a side (US-60, US-52): my friends, then the members of my
 * teams, guests included, so a team's guest is picked again instead of being created twice. Each
 * person once, a friend before a teammate; the ones in `excluded` (me, already on a side) left out.
 */
export function sideCandidates(
  friends: readonly PersonIn[],
  teams: readonly TeamIn[],
  excluded: ReadonlySet<string>,
): Candidate[] {
  const byId = new Map<string, Candidate>();
  const offer = (person: PersonIn, from: string) => {
    const id = person.playerId;
    if (!id || excluded.has(id) || byId.has(id)) return;
    byId.set(id, {
      playerId: id,
      displayName: person.displayName ?? '',
      handle: person.handle,
      photoUrl: person.photoUrl,
      sex: person.sex,
      guest: person.guest ?? false,
      from,
    });
  };
  friends.forEach((friend) => offer(friend, 'Ami'));
  teams.forEach((team) => (team.members ?? []).forEach((member) => offer(member, team.name ?? '')));
  return [...byId.values()];
}
