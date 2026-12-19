/** The card editor (US-66, #319), without React: what can be changed, and what a change gives. */

import { TIER_LABELS, type BadgeFamily, type BadgeTier } from '@/features/badge';
import { MYTHIC_SETS } from '@/shared/theme/cardArt';

import { isWorn, wearing, type CardReward, type MyCardLook, type RewardKind } from './cardRewards';

/** What the player changes, one at a time. */
export type Category =
  'FAVOURITES' | 'FRAME' | 'BACKGROUND' | 'AURA' | 'ACCENT' | 'RATING' | 'TITLE' | 'MYTHIC';

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'FAVOURITES', label: 'Favoris' },
  { value: 'FRAME', label: 'Cadre' },
  { value: 'BACKGROUND', label: 'Fond' },
  { value: 'AURA', label: 'Aura' },
  { value: 'ACCENT', label: 'Couleur' },
  { value: 'RATING', label: 'Note' },
  { value: 'TITLE', label: 'Titre' },
  { value: 'MYTHIC', label: 'Mythique' },
];

/** The kinds of pieces each category shows. */
export const KINDS_OF: Record<Category, RewardKind[]> = {
  FAVOURITES: [],
  FRAME: ['FRAME'],
  BACKGROUND: ['BACKGROUND'],
  AURA: ['AURA'],
  ACCENT: ['ACCENT'],
  RATING: ['RATING_NUMBER', 'RATING_SHAPE', 'RATING_STYLE'],
  TITLE: [],
  MYTHIC: [],
};

/** A title for my card: the one of a badge, or an atout open to everyone (no family). */
export type CardTitle = {
  /** The atout's code, as it is saved. */
  value: string;
  title: string;
  tier: BadgeTier | null;
  family: BadgeFamily | null;
};

/** Where a title stands in the list (#326): a level, a badge without levels, or open to everyone. */
export type TitleLevel = BadgeTier | 'SINGLE' | 'FREE';

/** The rarest first, like the badges; what takes nothing comes last. */
const TITLE_LEVELS: readonly TitleLevel[] = [
  'MYTHIC',
  'LEGEND',
  'DIAMOND',
  'PLATINUM',
  'GOLD',
  'SILVER',
  'BRONZE',
  'SINGLE',
  'FREE',
];

const titleLevel = ({ tier, family }: CardTitle): TitleLevel =>
  family === null ? 'FREE' : (tier ?? 'SINGLE');

/** My titles by level, without the levels I have nothing at. */
export function titleGroups<T extends CardTitle>(
  titles: readonly T[],
): { level: TitleLevel; label: string; titles: T[] }[] {
  return TITLE_LEVELS.map((level) => ({
    level,
    label: level === 'SINGLE' ? 'Sans niveau' : level === 'FREE' ? 'Pour tous' : TIER_LABELS[level],
    titles: titles.filter((title) => titleLevel(title) === level),
  })).filter((group) => group.titles.length > 0);
}

/** "Débloqué : tu as joué 10 matchs." from what the API says of a badge I have. */
export function unlockedBy(reason: string | null | undefined): string | null {
  return reason ? `Débloqué : ${reason.charAt(0).toLowerCase()}${reason.slice(1)}` : null;
}

/** My card as I am composing it. */
export type Draft = { look: MyCardLook; title: CardTitle | null };

/** The mythic pieces, unlocked together by a feat (#317). */
export type MythicSet = {
  code: string;
  title: string;
  goal: string;
  unlocked: boolean;
  isNew: boolean;
  background: string;
};

const MYTHIC_BACKGROUNDS = new Set(MYTHIC_SETS.map((set) => set.background));
const MYTHIC_CODES = new Set(MYTHIC_SETS.map((set) => set.code));

export function isMythicPiece({ kind, code }: Pick<CardReward, 'kind' | 'code'>): boolean {
  if (kind === 'BACKGROUND') return MYTHIC_BACKGROUNDS.has(code);
  return (kind === 'FRAME' || kind === 'AURA') && MYTHIC_CODES.has(code);
}

export function mythicSets(rewards: readonly CardReward[]): MythicSet[] {
  return MYTHIC_SETS.flatMap(({ code, background }) => {
    const pieces = rewards.filter(
      (reward) => isMythicPiece(reward) && (reward.code === code || reward.code === background),
    );
    const frame = pieces.find((piece) => piece.kind === 'FRAME');
    return frame
      ? [
          {
            code,
            background,
            title: frame.title,
            goal: frame.goal,
            unlocked: pieces.every((piece) => piece.unlocked),
            isNew: pieces.some((piece) => piece.isNew),
          },
        ]
      : [];
  });
}

/** The categories holding a piece unlocked since my last visit, marked on their tab. */
export function newCategories(rewards: readonly CardReward[]): Set<Category> {
  return new Set(
    CATEGORIES.filter(({ value }) =>
      value === 'MYTHIC'
        ? mythicSets(rewards).some((set) => set.isNew)
        : rewards.some(
            (reward) =>
              reward.isNew && KINDS_OF[value].includes(reward.kind) && !isMythicPiece(reward),
          ),
    ).map(({ value }) => value),
  );
}

/**
 * The category the editor opens on (#393): the first one with a new piece, so "Nouvelle
 * récompense !" lands on it; else the frames.
 */
export function startCategory(rewards: readonly CardReward[]): Category {
  const news = newCategories(rewards);
  return CATEGORIES.find(({ value }) => news.has(value))?.value ?? 'FRAME';
}

/** The whole set on my card, in its own colours. */
export function wearingSet(look: MyCardLook, set: Pick<MythicSet, 'code' | 'background'>) {
  return {
    ...look,
    frame: set.code,
    background: set.background,
    aura: set.code,
    accent: 'CLASSIC',
    ratingStyle: 'CLASSIC',
  };
}

export function isSetWorn(look: MyCardLook, set: Pick<MythicSet, 'code' | 'background'>): boolean {
  return look.frame === set.code && look.background === set.background && look.aura === set.code;
}

/** "Surprends-moi": a card drawn among what I unlocked, with one of my badges now and then. */
export function surprise(
  draft: Draft,
  rewards: readonly CardReward[],
  titles: readonly CardTitle[],
  random: () => number = Math.random,
): Draft {
  const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(random() * list.length)];
  const kinds: RewardKind[] = ['FRAME', 'BACKGROUND', 'AURA', ...KINDS_OF.RATING];
  let look: MyCardLook = { ...draft.look, accent: 'CLASSIC' };
  // The colours of the pieces themselves half the time: they were drawn together.
  if (random() < 0.5) kinds.push('ACCENT');
  for (const kind of kinds) {
    const mine = rewards.filter((reward) => reward.kind === kind && reward.unlocked);
    // Another one than mine when there is one: a surprise that changes nothing is none.
    const others = mine.filter((reward) => !isWorn(draft.look, reward));
    const chosen = pick(others.length > 0 ? others : mine);
    if (chosen) look = wearing(look, chosen);
  }
  const badges = titles.filter((title) => title.family !== null);
  const title = random() < 0.4 ? (pick(badges) ?? draft.title) : draft.title;
  return { look, title };
}

/** The card and where it comes from, so a change can be undone. */
export type History = { past: Draft[]; now: Draft; merge: string | null };

/** How many changes can be undone. */
export const UNDO_MAX = 40;

export type Change =
  /** `merge`: the changes of one gesture, a slider dragged, are undone in one go. */
  | { type: 'set'; draft: Draft; merge?: string }
  | { type: 'undo' }
  | { type: 'reset'; draft: Draft };

export const startHistory = (now: Draft): History => ({ past: [], now, merge: null });

export function history(state: History, change: Change): History {
  if (change.type === 'reset') return startHistory(change.draft);
  if (change.type === 'undo') {
    const last = state.past.at(-1);
    return last ? { past: state.past.slice(0, -1), now: last, merge: null } : state;
  }
  if (same(state.now, change.draft)) return state;
  const merge = change.merge ?? null;
  return {
    past: merge && merge === state.merge ? state.past : [...state.past, state.now].slice(-UNDO_MAX),
    now: change.draft,
    merge,
  };
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A number typed for the shirt: 1 to 99; null when it is not one yet. */
export function shirtNumber(text: string): number | null {
  const digits = text.replace(/\D/g, '').slice(0, 2);
  const number = Number(digits);
  return number >= 1 ? number : null;
}
