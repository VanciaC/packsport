/**
 * #350: each player declares their own goals and assists; the manager of their side accepts or
 * corrects them. Only accepted stats count. Without React.
 */
import { ASSISTS, GOALS } from './matchSheet';

type Stats = Readonly<Record<string, number | null>>;

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/**
 * What a player declared, in words: "2 buts · 1 passe déc.", or "Aucun but" for nothing. #373: a
 * stat they don't remember says so, "Ne sait plus" when it is all of them.
 */
export function declarationText(stats: Stats): string {
  const goals = stats[GOALS];
  const assists = stats[ASSISTS];
  if (goals === null && assists === null) return 'Ne sait plus';
  const parts = [
    goals === null ? 'buts ?' : (goals ?? 0) > 0 ? plural(goals ?? 0, 'but', 'buts') : null,
    assists === null
      ? 'passes ?'
      : (assists ?? 0) > 0
        ? plural(assists ?? 0, 'passe déc.', 'passes déc.')
        : null,
  ].filter((part): part is string => part !== null);
  return parts.length === 0 ? 'Aucun but' : parts.join(' · ');
}
