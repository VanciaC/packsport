/** The part of a match the invitation panel reads (US-54). */
export type InvitableMatch = {
  maxPlayersPerSide?: number;
  sideA?: SideLike;
  sideB?: SideLike;
};

type SideLike = { players?: readonly { id?: string }[]; invited?: readonly { id?: string }[] };

/** Spots left on a side once its players and the pending invitations are counted. */
export function freeSpots(match: InvitableMatch, side: 'A' | 'B'): number {
  const view = side === 'A' ? match.sideA : match.sideB;
  const taken = (view?.players?.length ?? 0) + (view?.invited?.length ?? 0);
  return Math.max(0, (match.maxPlayersPerSide ?? 0) - taken);
}

/** Who cannot be invited: everyone already playing or invited, on either side. */
export function takenInMatch(match: InvitableMatch): Set<string> {
  return new Set(
    [match.sideA, match.sideB]
      .flatMap((side) => [...(side?.players ?? []), ...(side?.invited ?? [])])
      .map((player) => player.id)
      .filter((id): id is string => Boolean(id)),
  );
}

/** "2 places libres", "1 place libre", "Complet". */
export function spotsText(count: number): string {
  if (count === 0) return 'Complet';
  return `${count} place${count > 1 ? 's' : ''} libre${count > 1 ? 's' : ''}`;
}
