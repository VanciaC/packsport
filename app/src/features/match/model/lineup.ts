/** The part of a match the line-up panel reads (#210). */
export type LineupMatch = {
  playersPerSide?: number;
  canEditLineup?: readonly ('A' | 'B')[];
  sideA?: LineupSide;
  sideB?: LineupSide;
};

type LineupSide = { referentId?: string | null; players?: readonly { id?: string }[] };

/** The sides whose line-up the player edits now: the ones they manage, until kickoff. */
export function editableSides(match: LineupMatch): ('A' | 'B')[] {
  return [...(match.canEditLineup ?? [])];
}

/** The side's referent manages it and stays in the match; everyone else can be taken out. */
export function canTakeOut(match: LineupMatch, side: 'A' | 'B', playerId: string): boolean {
  const view = side === 'A' ? match.sideA : match.sideB;
  return editableSides(match).includes(side) && view?.referentId !== playerId;
}

/** "Il manque 2 joueurs", "Il manque 1 joueur", or null once the starters are there. */
export function missingText(match: LineupMatch, side: 'A' | 'B'): string | null {
  const view = side === 'A' ? match.sideA : match.sideB;
  const missing = (match.playersPerSide ?? 0) - (view?.players?.length ?? 0);
  if (missing <= 0) return null;
  return `Il manque ${missing} joueur${missing > 1 ? 's' : ''} avant le coup d’envoi`;
}
