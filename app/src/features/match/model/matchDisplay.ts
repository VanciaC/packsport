/** How a match reads in "Mes matchs" (#32), without React. */

const WHEN = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** "jeu. 20 nov., 19:30", in the player's time zone. */
export function matchWhen(playedAt: string | null | undefined): string {
  return playedAt ? WHEN.format(new Date(playedAt)) : '';
}

/** The name of a side: its own, else "Équipe A" or "Équipe B". */
export function sideLabel(name: string | null | undefined, side: 'A' | 'B'): string {
  return name?.trim() || `Équipe ${side}`;
}

/** Goals of each side over the periods (one in football), or null without a score. */
export function totals(
  score: readonly { sideA?: number; sideB?: number }[] | null | undefined,
): { a: number; b: number } | null {
  if (!score || score.length === 0) return null;
  return score.reduce(
    (sum, period) => ({ a: sum.a + (period.sideA ?? 0), b: sum.b + (period.sideB ?? 0) }),
    { a: 0, b: 0 },
  );
}

/** "Victoire", "Défaite" or "Nul" for the player's side; null if they did not play or no score. */
export function outcome(
  score: readonly { sideA?: number; sideB?: number }[] | null | undefined,
  mySide: 'A' | 'B' | null | undefined,
): 'Victoire' | 'Défaite' | 'Nul' | null {
  const sum = totals(score);
  if (!sum || !mySide) return null;
  const [mine, other] = mySide === 'A' ? [sum.a, sum.b] : [sum.b, sum.a];
  if (mine === other) return 'Nul';
  return mine > other ? 'Victoire' : 'Défaite';
}
