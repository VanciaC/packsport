import type { components } from '@/shared/api/schema';
import { agree } from '@/shared/grammar';

import { formatRating } from './cardDisplay';
import { isOneMatch, signed, type CardPeriod } from './cardPeriod';
import { categoryLabel } from './categoryLabel';
import { categoryWords, pick } from './coachingTips';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * "Mon suivi" on the back of the player's own card (US-36, #57): at most three remarks, one of
 * each kind, on key points only. The progress (the category that went up the most), the point to
 * work on (a category going down, or clearly below the overall) with a tip, and the stats that
 * stand out against the matches the card is compared with (RG-17). On a one-match card, against
 * the match before, and the stats are what stood out in that match. Pure, so the thresholds are
 * tested apart from the screen.
 */
export type Remark = {
  kind: 'progress' | 'work' | 'stats';
  /** "Progrès", "À travailler", "Tes stats". */
  label: string;
  /** The number on the right: "+0.6", "6.1", "+2". */
  figure: string;
  title: string;
  body: string;
  /** The whole remark, for screen readers. */
  spoken: string;
};

export type FollowUp = {
  /** What the remarks are measured against: "face aux 30 jours d’avant". */
  against: string;
  /** In order: progress, work, stats; empty while there is not enough to say. */
  remarks: Remark[];
  /** What the back says when there is no remark. */
  empty: { title: string; body: string };
};

/** A category must go up by this much to be a progress. */
export const PROGRESS_MIN = 0.3;
/** A category going down by this much is the point to work on. */
export const DROP_MIN = 0.3;
/** Otherwise, the lowest category is one when it is this far below the overall. */
export const GAP_MIN = 0.5;
/** Over 30 days, a stat is worth a word when it went up by this much. */
export const STAT_GAIN_MIN = 2;
/** Over a season or every match, when its rate per match went up by this much. */
export const RATE_GAIN_MIN = 0.3;
/** A record is worth a word from this many matches, with more than half won. */
export const RECORD_MATCHES_MIN = 3;

const LABELS = { progress: 'Progrès', work: 'À travailler', stats: 'Tes stats' } as const;

const AGAINST: Record<CardPeriod, string> = {
  LAST_30_DAYS: 'face aux 30 jours d’avant',
  SEASON: 'face à ta carte d’il y a 30 jours',
  ALL_TIME: 'face à ta carte d’il y a 30 jours',
  LAST_MATCH: 'face à ton match d’avant',
  MATCH: 'face à ton match d’avant',
};

const WAITING = {
  title: 'Ton suivi arrive bientôt',
  body: 'Encore quelques matchs notés et on te dira ce qui progresse, ce qui coince, et comment t’améliorer.',
};

const STEADY = {
  title: 'Dans la lignée de ton match d’avant',
  body: 'Pas de grosse différence cette fois : tes coéquipiers te notent comme d’habitude. Continue comme ça.',
};

export function followUp(card: PlayerCard, period: CardPeriod): FollowUp {
  // US-36: a different tip after each debrief, when the category has several. A one-match card
  // counts one match: the day of the match changes the tip from one match card to the next.
  const seed = isOneMatch(period) ? dayOf(card.periodStart) : (card.matchesRated ?? 0);
  const lines = categories(card);
  const progress = progressRemark(lines, seed);
  const work = workRemark(
    lines,
    card.overallValue ?? null,
    progress?.code ?? null,
    period,
    seed,
    card.sex,
  );
  const stats = isOneMatch(period) ? matchStatsRemark(card) : statsRemark(card, period);
  return {
    against: AGAINST[period],
    remarks: [progress?.remark, work, stats].filter((remark): remark is Remark => !!remark),
    empty: isOneMatch(period) ? STEADY : WAITING,
  };
}

function dayOf(iso: string | null | undefined): number {
  return iso ? Math.floor(new Date(iso).getTime() / 86_400_000) : 0;
}

type Line = { code: string; name: string; value: number; change: number | null };

/** The shown categories (RG-09): a hidden one says nothing yet. */
function categories(card: PlayerCard): Line[] {
  return (card.categories ?? []).flatMap((category) => {
    if (!category.shown || category.value == null || !category.code) return [];
    return [
      {
        code: category.code,
        name: categoryLabel(category.code, category.name).name,
        value: category.value,
        change: category.change ?? null,
      },
    ];
  });
}

function remark(kind: Remark['kind'], figure: string, title: string, body: string): Remark {
  const label = LABELS[kind];
  return { kind, label, figure, title, body, spoken: `${label}, ${figure} : ${title}. ${body}` };
}

/** The category that went up the most, the first one on a tie; none under the threshold. */
function progressRemark(lines: Line[], seed: number): { code: string; remark: Remark } | null {
  let best: Line | null = null;
  for (const line of lines) {
    if (line.change === null || line.change < PROGRESS_MIN) continue;
    if (best === null || line.change > (best.change ?? 0)) best = line;
  }
  if (!best) return null;
  const words = categoryWords(best.code, best.name);
  return {
    code: best.code,
    remark: remark(
      'progress',
      signed(best.change!),
      `${words.subject} progresse`,
      pick(words.cheers, seed),
    ),
  };
}

/**
 * The category going down the most; without one, the lowest when it is clearly below the
 * overall. Never the category of the progress.
 */
function workRemark(
  lines: Line[],
  overall: number | null,
  progressCode: string | null,
  period: CardPeriod,
  seed: number,
  sex: PlayerCard['sex'],
): Remark | null {
  const candidates = lines.filter((line) => line.code !== progressCode);
  let drop: Line | null = null;
  for (const line of candidates) {
    if (line.change === null || line.change > -DROP_MIN) continue;
    if (drop === null || line.change < (drop.change ?? 0)) drop = line;
  }
  if (drop) {
    const words = categoryWords(drop.code, drop.name);
    const since = isOneMatch(period)
      ? `Tes coéquipiers t’ont moins bien ${agree(sex, 'noté', 'notée')} qu’au match d’avant.`
      : period === 'LAST_30_DAYS'
        ? 'Tes coéquipiers te notent moins bien que le mois d’avant.'
        : 'Tes coéquipiers te notent moins bien qu’il y a un mois.';
    return remark(
      'work',
      signed(drop.change!),
      `${words.subject} a baissé`,
      `${since} ${pick(words.tips, seed)}`,
    );
  }
  if (overall === null) return null;
  let lowest: Line | null = null;
  for (const line of candidates) {
    if (lowest === null || line.value < lowest.value) lowest = line;
  }
  if (!lowest || overall - lowest.value < GAP_MIN) return null;
  const words = categoryWords(lowest.code, lowest.name);
  return remark(
    'work',
    formatRating(lowest.value),
    `${words.subject}, ton point faible`,
    `C’est là que tes coéquipiers te notent le moins. ${pick(words.tips, seed)}`,
  );
}

function total(stats: PlayerCard['stats'], code: string): number {
  return stats?.find((stat) => stat.code === code)?.total ?? 0;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count > 1 ? many : one}`;
}

/**
 * The stat that stands out, in this order: man of the match titles, goals, assists, then a
 * winning record. Only good news: the categories already say what to work on.
 */
function statsRemark(card: PlayerCard, period: CardPeriod): Remark | null {
  const earlier = card.earlier;
  const played = card.matchesPlayed ?? 0;
  if (played === 0) return null;
  const titles = card.manOfTheMatch;
  const earlierTitles = earlier?.manOfTheMatch ?? 0;
  const homme = agree(card.sex, 'Homme', 'Femme');
  if (titles != null && titles > 0 && (period !== 'LAST_30_DAYS' || titles > earlierTitles)) {
    return remark(
      'stats',
      String(titles),
      titles > 1
        ? `${titles} fois ${homme} du match`
        : `${agree(card.sex, 'Élu', 'Élue')} ${homme} du match`,
      titles > 1
        ? 'Tes potes comptent sur toi dans les gros matchs. Continue comme ça.'
        : `Tes potes t’ont ${agree(card.sex, 'remarqué', 'remarquée')}. Continue sur ta lancée.`,
    );
  }
  const goals = statGain(card, 'GOALS', period);
  if (goals) {
    return remark(
      'stats',
      goals.figure,
      `${plural(goals.now, 'but', 'buts')}, ${goals.words}`,
      'Tu es sur ta lancée devant le but. Garde ce réflexe de frapper vite.',
    );
  }
  const assists = statGain(card, 'ASSISTS', period);
  if (assists) {
    return remark(
      'stats',
      assists.figure,
      `${plural(assists.now, 'passe décisive', 'passes décisives')}, ${assists.words}`,
      'Tu fais briller les autres. Continue de lever la tête avant de frapper.',
    );
  }
  const wins = card.record?.wins ?? 0;
  if (played >= RECORD_MATCHES_MIN && wins * 2 > played) {
    return remark(
      'stats',
      `${wins} / ${played}`,
      `${plural(wins, 'victoire', 'victoires')} sur ${played} matchs`,
      'Plus d’un match sur deux gagné. Continue sur ta lancée.',
    );
  }
  return null;
}

/**
 * What stood out in the match, in the same order: the title, the goals, the assists, the win.
 * Only good news, as over a period.
 */
function matchStatsRemark(card: PlayerCard): Remark | null {
  if ((card.matchesPlayed ?? 0) === 0) return null;
  const homme = agree(card.sex, 'Homme', 'Femme');
  if ((card.manOfTheMatch ?? 0) > 0) {
    return remark(
      'stats',
      '1',
      `${agree(card.sex, 'Élu', 'Élue')} ${homme} du match`,
      `Tes potes t’ont ${agree(card.sex, 'remarqué', 'remarquée')}. Continue sur ta lancée.`,
    );
  }
  const goals = total(card.stats, 'GOALS');
  if (goals > 0) {
    return remark(
      'stats',
      String(goals),
      `${plural(goals, 'but', 'buts')} dans ce match`,
      goals > 1
        ? 'Tu as fait trembler les filets. Garde ce réflexe de frapper vite.'
        : 'Tu as trouvé le chemin des filets. Garde ce réflexe de frapper vite.',
    );
  }
  const assists = total(card.stats, 'ASSISTS');
  if (assists > 0) {
    return remark(
      'stats',
      String(assists),
      `${plural(assists, 'passe décisive', 'passes décisives')} dans ce match`,
      'Tu fais briller les autres. Continue de lever la tête avant de frapper.',
    );
  }
  if ((card.record?.wins ?? 0) > 0) {
    return remark(
      'stats',
      'V',
      'Match gagné',
      'Une victoire de plus au compteur. Continue sur ta lancée.',
    );
  }
  return null;
}

/**
 * A stat that went up against the matches the card is compared with. Over 30 days both windows
 * last 30 days, so the totals compare; over a season or every match, the rates per match do.
 */
function statGain(
  card: PlayerCard,
  code: string,
  period: CardPeriod,
): { now: number; figure: string; words: string } | null {
  const earlier = card.earlier;
  const now = total(card.stats, code);
  if (!earlier || now === 0) return null;
  const before = total(earlier.stats, code);
  if (period === 'LAST_30_DAYS') {
    const gain = now - before;
    if (gain < STAT_GAIN_MIN) return null;
    return { now, figure: `+${gain}`, words: `${gain} de plus que le mois d’avant` };
  }
  const played = card.matchesPlayed ?? 0;
  const earlierPlayed = earlier.matchesPlayed ?? 0;
  if (earlierPlayed === 0 || played === 0) return null;
  const rate = now / played;
  const gain = rate - before / earlierPlayed;
  if (gain < RATE_GAIN_MIN) return null;
  const perMatch = formatRating(rate);
  return { now, figure: `+${formatRating(gain)}`, words: `${perMatch} par match, en hausse` };
}
