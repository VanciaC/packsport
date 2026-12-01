/**
 * The record of the card's period (US-33, #54), without React: won, drawn, lost, the win rate,
 * and goals and assists per match.
 */
export type RecordSummary = {
  wins: number;
  draws: number;
  losses: number;
  /** Matches with a result: the ones the rate is over. */
  decided: number;
  /** Won matches out of the decided ones, 0 to 100; null without any. */
  winRate: number | null;
  /** Per match played (rated or not), one decimal; null without a match. */
  goalsPerMatch: number | null;
  assistsPerMatch: number | null;
};

export function recordSummary(card: {
  record?: { wins?: number; draws?: number; losses?: number } | null;
  matchesPlayed?: number;
  stats?: readonly { code?: string; total?: number }[] | null;
}): RecordSummary {
  const wins = card.record?.wins ?? 0;
  const draws = card.record?.draws ?? 0;
  const losses = card.record?.losses ?? 0;
  const decided = wins + draws + losses;
  const played = card.matchesPlayed ?? 0;
  const total = (code: string) => card.stats?.find((stat) => stat.code === code)?.total ?? 0;
  const perMatch = (value: number) => (played > 0 ? Math.round((value / played) * 10) / 10 : null);
  return {
    wins,
    draws,
    losses,
    decided,
    winRate: decided > 0 ? Math.round((wins / decided) * 100) : null,
    goalsPerMatch: perMatch(total('GOALS')),
    assistsPerMatch: perMatch(total('ASSISTS')),
  };
}
