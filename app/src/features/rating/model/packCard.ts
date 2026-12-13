import { formatRating } from './cardDisplay';
import type { HistoryEntry } from './cardHistory';
import { isOneMatch, shortDate, type CardPeriod } from './cardPeriod';
import type { RadarLine } from './myCard';
import type { RecordSummary } from './record';

/**
 * What the "Mon Pack" card (#281) shows beyond the ratings themselves: the trend sticker, the
 * star on the best category, the lines of the folded sections and the back's "Ton meilleur
 * match". Pure, so the rules are tested apart from the screens.
 */

/**
 * The overall's change (RG-17), twice on the card: the sticker on the overall block ("▲ 0.3", or
 * none) and the legend at the card's foot, which repeats it and says what it is measured against.
 */
export type Trend = {
  /** "▲ 0.3", "▼ 0.2", "=" when it did not move; null when there is nothing to compare. */
  badge: string | null;
  tone: 'up' | 'down' | 'steady' | 'none';
  /** After the badge: "de mieux qu’au match d’avant". */
  legend: string;
  /** The whole sentence, for screen readers. */
  spoken: string;
};

/** What each period is compared with, as the legend says it. */
function comparedWith(period: CardPeriod): { than: string; steady: string; none: string } {
  if (isOneMatch(period)) {
    return {
      than: 'qu’au match d’avant',
      steady: 'Stable depuis le match d’avant',
      none: 'Pas de match d’avant à comparer',
    };
  }
  if (period === 'LAST_30_DAYS') {
    return {
      than: 'que les 30 jours d’avant',
      steady: 'Stable face aux 30 jours d’avant',
      none: 'Pas assez de notes les 30 jours d’avant',
    };
  }
  return {
    than: 'qu’il y a 30 jours',
    steady: 'Stable depuis 30 jours',
    none: 'Pas assez de notes il y a 30 jours',
  };
}

/** Null without an overall rating: nothing on the card to explain yet. */
export function overallTrend(
  overall: number | null | undefined,
  change: number | null | undefined,
  period: CardPeriod,
): Trend | null {
  if (overall === null || overall === undefined) return null;
  const words = comparedWith(period);
  if (change === null || change === undefined || Number.isNaN(change)) {
    return { badge: null, tone: 'none', legend: words.none, spoken: words.none };
  }
  const text = formatRating(Math.abs(change));
  if (Number(text) === 0) {
    return { badge: '=', tone: 'steady', legend: words.steady, spoken: words.steady };
  }
  const up = change > 0;
  const legend = `de ${up ? 'mieux' : 'moins'} ${words.than}`;
  return {
    badge: `${up ? '▲' : '▼'} ${text}`,
    tone: up ? 'up' : 'down',
    legend,
    spoken: `${text} ${legend}`,
  };
}

/**
 * The category with the star: the highest shown value, the first one on a tie; none while no
 * category is shown yet (RG-09), so the star never marks a dash.
 */
export function bestIndex(lines: readonly RadarLine[]): number | null {
  return extremeIndex(lines, (value, best) => value > best);
}

/** The category to work on: the lowest shown value, the first one on a tie; none while hidden. */
export function weakestIndex(lines: readonly RadarLine[]): number | null {
  return extremeIndex(lines, (value, worst) => value < worst);
}

function extremeIndex(
  lines: readonly RadarLine[],
  beats: (value: number, current: number) => boolean,
): number | null {
  let found: number | null = null;
  lines.forEach((line, index) => {
    if (!line.shown || line.value === null) return;
    const current = found === null ? null : lines[found]?.value;
    if (current === null || current === undefined || beats(line.value, current)) found = index;
  });
  return found;
}

/**
 * The line under "Mon profil" while folded: "Point fort : Vitesse · À travailler : Défense".
 * One category shown: its strong point alone. None shown yet: why the profile is empty.
 */
export function profileLine(lines: readonly RadarLine[]): string {
  const best = bestIndex(lines);
  const weakest = weakestIndex(lines);
  if (best === null || weakest === null) return 'Pas encore assez de notes';
  const strong = `Point fort : ${lines[best]?.name ?? ''}`;
  if (best === weakest) return strong;
  return `${strong} · À travailler : ${lines[weakest]?.name ?? ''}`;
}

/** The line under "Bilan" while folded: "33 % de victoires · 2 V · 1 N · 3 D". */
export function recordLine(summary: RecordSummary): string {
  if (summary.winRate === null) return 'Pas encore de résultat';
  return `${summary.winRate} % de victoires · ${summary.wins} V · ${summary.draws} N · ${summary.losses} D`;
}

/**
 * Under the signed ratings on the back: "+ 8 votes anonymes". `ratedBy` counts every rater of the
 * card; none when every rater signed.
 */
export function anonymousLine(ratedBy: number | undefined, signers: number): string | null {
  const anonymous = Math.max(0, (ratedBy ?? 0) - signers);
  if (anonymous === 0) return null;
  return anonymous > 1 ? `+ ${anonymous} votes anonymes` : '+ 1 vote anonyme';
}

/** "Ton meilleur match" on the back of the card. */
export type BestMatch = { matchId: string; line: string; spoken: string };

/**
 * The match of the history with the highest overall (US-18 rows): "26 nov. · UrbanSoccer Lyon ·
 * 7.9 de moyenne". A locked match (RG-04) or one without a rating yet does not count; the latest
 * one wins a tie, the player remembers it better. None when no match counts.
 */
export function bestMatch(entries: readonly HistoryEntry[]): BestMatch | null {
  let best: HistoryEntry | null = null;
  for (const entry of entries) {
    if (entry.locked || entry.overall === null || entry.overall === undefined) continue;
    if (!entry.matchId || !entry.playedAt) continue;
    const top: number | null | undefined = best?.overall;
    if (
      best === null ||
      top === null ||
      top === undefined ||
      entry.overall > top ||
      (entry.overall === top && entry.playedAt > (best.playedAt ?? ''))
    ) {
      best = entry;
    }
  }
  if (!best?.matchId || !best.playedAt) return null;
  const date = shortDate(best.playedAt);
  const place = best.location?.trim();
  const rating = formatRating(best.overall);
  return {
    matchId: best.matchId,
    line: [date, place, `${rating} de moyenne`].filter(Boolean).join(' · '),
    spoken: `Ton meilleur match : le ${date}${place ? `, à ${place}` : ''}, ${rating} de moyenne`,
  };
}
