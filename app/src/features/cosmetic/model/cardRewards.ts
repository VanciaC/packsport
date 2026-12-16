/** US-62 (#300), without React: the rewards that customise my card, as the API sends them. */

import type { components } from '@/shared/api/schema';

export type RewardKind =
  'BACKGROUND' | 'FRAME' | 'ACCENT' | 'AURA' | 'RATING_SHAPE' | 'RATING_STYLE' | 'RATING_NUMBER';

export type CardReward = {
  kind: RewardKind;
  code: string;
  title: string;
  /** What it takes: "Débloquer 5 badges Régularité". */
  goal: string;
  unlocked: boolean;
  /** How far I am, up to `target`. */
  measure: number;
  target: number;
  isNew: boolean;
};

export type CardSettings = Required<components['schemas']['CardSettings']>;

/** The codes of the pieces of my card, and its settings (#317). */
export type MyCardLook = {
  background: string;
  frame: string;
  accent: string;
  aura: string;
  ratingShape: string;
  ratingStyle: string;
  ratingNumber: string;
  settings: CardSettings;
};

export type MyCardRewards = { look: MyCardLook; rewards: CardReward[] };

const PIECES: Record<RewardKind, Exclude<keyof MyCardLook, 'settings'>> = {
  BACKGROUND: 'background',
  FRAME: 'frame',
  ACCENT: 'accent',
  AURA: 'aura',
  RATING_SHAPE: 'ratingShape',
  RATING_STYLE: 'ratingStyle',
  RATING_NUMBER: 'ratingNumber',
};

const KIND_LABELS: Record<RewardKind, string> = {
  BACKGROUND: 'Fond',
  FRAME: 'Cadre',
  AURA: 'Aura',
  ACCENT: 'Couleur',
  RATING_SHAPE: 'Forme de la note',
  RATING_STYLE: 'Style de la note',
  RATING_NUMBER: 'Chiffre de la note',
};

/** The look with that piece on it. */
export function wearing(look: MyCardLook, reward: CardReward): MyCardLook {
  return { ...look, [PIECES[reward.kind]]: reward.code };
}

export function isWorn(look: MyCardLook, reward: CardReward): boolean {
  return look[PIECES[reward.kind]] === reward.code;
}

/** How far along a locked reward is: "3 / 5"; null when it takes a single badge. */
export function rewardProgress(reward: CardReward): string | null {
  return reward.unlocked || reward.target <= 1 ? null : `${reward.measure} / ${reward.target}`;
}

/** The row of "Du nouveau !": the reward by its name, or how many; null for none. */
export function rewardNews(
  rewards: readonly CardReward[],
): { label: string; detail: string; count: number } | null {
  const fresh = rewards.filter((reward) => reward.isNew);
  if (fresh.length === 0) return null;
  if (fresh.length > 1) {
    return {
      label: `${fresh.length} récompenses pour ta carte`,
      detail: 'Va la personnaliser',
      count: fresh.length,
    };
  }
  const [reward] = fresh;
  const kind = KIND_LABELS[reward!.kind];
  return { label: 'Nouvelle récompense !', detail: `${kind} · ${reward!.title}`, count: 1 };
}
