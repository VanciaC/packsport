import { agree, type Sex } from '@/shared/grammar';

import { formatRating } from './cardDisplay';
import { ownScore, RESULTS, type HistoryEntry } from './cardHistory';
import { isOneMatch, type CardPeriod } from './cardPeriod';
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
 * The categories with the star: the highest rating shown, all of them when several share it as
 * written on the card (5.8 and 5.8); none while no category is shown yet (RG-09), so the star
 * never marks a dash.
 */
export function bestIndexes(lines: readonly RadarLine[]): number[] {
  return extremeIndexes(lines, Math.max);
}

/** The categories to work on: the lowest rating shown, all of them on a tie. */
export function weakestIndexes(lines: readonly RadarLine[]): number[] {
  return extremeIndexes(lines, Math.min);
}

function extremeIndexes(
  lines: readonly RadarLine[],
  pick: (...values: number[]) => number,
): number[] {
  const values = lines.map((line) =>
    line.shown && line.value !== null ? Number(formatRating(line.value)) : null,
  );
  const extreme = pick(...values.filter((value) => value !== null));
  return values.flatMap((value, index) => (value === extreme ? [index] : []));
}

/** "Vitesse", "Vitesse, Passe", "Vitesse, Passe +2": the line stays short. */
function names(lines: readonly RadarLine[], indexes: readonly number[]): string {
  const shown = indexes.slice(0, 2).map((index) => lines[index]?.name ?? '');
  return shown.join(', ') + (indexes.length > 2 ? ` +${indexes.length - 2}` : '');
}

/**
 * The line under "Mon profil" while folded: "Point fort : Vitesse · À travailler : Défense".
 * One category shown: its strong point alone. The same rating everywhere: no strong point to
 * name. None shown yet: why the profile is empty.
 */
export function profileLine(lines: readonly RadarLine[]): string {
  const best = bestIndexes(lines);
  const weakest = weakestIndexes(lines);
  const [first] = best;
  if (first === undefined) return 'Pas encore assez de notes';
  if (best.length > 1 && best.length === lines.filter((line) => line.shown).length) {
    return `Profil équilibré : ${formatRating(lines[first]?.value)} partout`;
  }
  const strong = `${best.length > 1 ? 'Points forts' : 'Point fort'} : ${names(lines, best)}`;
  if (weakest[0] === first) return strong;
  return `${strong} · À travailler : ${names(lines, weakest)}`;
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

/**
 * "Ton meilleur match" on the back of the card, a ticket that opens the match card: the day in a
 * yellow block ("26", "nov", "2026": the year, so a December match read in January is clear),
 * the place in full, what the player did as chips, the rating.
 */
export type BestMatch = {
  matchId: string;
  day: string;
  month: string;
  year: string;
  /** Null without a place. */
  place: string | null;
  /** "Victoire 5 – 3", "2 buts", "1 passe déc.", "Femme du match". */
  chips: string[];
  rating: string;
  spoken: string;
};

const DATE_PARTS = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Europe/Paris',
});

function dateParts(iso: string): { day: string; month: string; year: string } {
  const parts = DATE_PARTS.formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((found) => found.type === type)?.value ?? '';
  // "déc." is short already: the block has no room for its dot.
  return { day: part('day'), month: part('month').replace('.', ''), year: part('year') };
}

function statOf(entry: HistoryEntry, code: string): number {
  return entry.stats?.find((stat) => stat.code === code)?.value ?? 0;
}

/** What the player did in the match: result and score, goals, assists, the title. */
function chipsOf(entry: HistoryEntry, sex: Sex): string[] {
  const chips: string[] = [];
  const score = ownScore(entry);
  if (entry.result)
    chips.push(score ? `${RESULTS[entry.result].label} ${score}` : RESULTS[entry.result].label);
  const goals = statOf(entry, 'GOALS');
  if (goals > 0) chips.push(goals > 1 ? `${goals} buts` : '1 but');
  const assists = statOf(entry, 'ASSISTS');
  if (assists > 0) chips.push(assists > 1 ? `${assists} passes déc.` : '1 passe déc.');
  if (entry.manOfTheMatch) chips.push(`${agree(sex, 'Homme', 'Femme')} du match`);
  return chips;
}

/**
 * The match of the history with the highest overall (US-18 rows). A locked match (RG-04) or one
 * without a rating yet does not count; the latest one wins a tie, the player remembers it
 * better. None when no match counts.
 */
export function bestMatch(entries: readonly HistoryEntry[], sex?: Sex): BestMatch | null {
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
  const { day, month, year } = dateParts(best.playedAt);
  const place = best.location?.trim() || null;
  const rating = formatRating(best.overall);
  const chips = chipsOf(best, sex);
  const said = [
    `Ton meilleur match : le ${day} ${month} ${year}`,
    place ? `à ${place}` : null,
    ...chips,
    `${rating} de moyenne`,
  ];
  return {
    matchId: best.matchId,
    day,
    month,
    year,
    place,
    chips,
    rating,
    spoken: `${said.filter(Boolean).join(', ')}. Ouvre ta carte de ce match`,
  };
}
