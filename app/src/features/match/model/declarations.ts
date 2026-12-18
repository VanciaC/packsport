/**
 * #350: each player declares their own goals and assists; the manager of their side accepts,
 * corrects or turns them down. Only accepted stats count. Without React.
 */
import { ASSISTS, GOALS } from './matchSheet';

type Stats = Readonly<Record<string, number>>;

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/** What a player declared, in words: "2 buts · 1 passe déc.", or "Aucun but" for nothing. */
export function declarationText(stats: Stats): string {
  const goals = stats[GOALS] ?? 0;
  const assists = stats[ASSISTS] ?? 0;
  const parts = [
    goals > 0 ? plural(goals, 'but', 'buts') : null,
    assists > 0 ? plural(assists, 'passe déc.', 'passes déc.') : null,
  ].filter((part): part is string => part !== null);
  return parts.length === 0 ? 'Aucun but' : parts.join(' · ');
}

/**
 * Before validating, what the creator should know, since nothing changes after: the goals not
 * shared out among the scorers yet and the declarations waiting. Null when everything is in.
 */
export function validationSummary(match: {
  score: { a: number; b: number } | null;
  playerStats: readonly { stats?: Stats }[];
  declarations: number;
}): string | null {
  if (!match.score) return null;
  const scored = match.score.a + match.score.b;
  const shared = match.playerStats.reduce((sum, line) => sum + (line.stats?.[GOALS] ?? 0), 0);
  const parts = [
    shared < scored ? `${shared} ${shared > 1 ? 'buts' : 'but'} sur ${scored} répartis` : null,
    match.declarations > 0
      ? plural(match.declarations, 'déclaration en attente', 'déclarations en attente')
      : null,
  ].filter((part): part is string => part !== null);
  return parts.length === 0 ? null : parts.join(' · ');
}
