/** US-62 (#300), without React: the rewards that customise my card, as the API sends them. */

export type RewardKind = 'BACKGROUND' | 'FRAME' | 'ACCENT';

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

/** The codes of the three pieces of my card. */
export type MyCardLook = { background: string; frame: string; accent: string };

export type MyCardRewards = { look: MyCardLook; rewards: CardReward[] };

const PIECES: Record<RewardKind, keyof MyCardLook> = {
  BACKGROUND: 'background',
  FRAME: 'frame',
  ACCENT: 'accent',
};

const KINDS: { value: RewardKind; label: string }[] = [
  { value: 'BACKGROUND', label: 'Fond' },
  { value: 'FRAME', label: 'Cadre' },
  { value: 'ACCENT', label: 'Couleur' },
];

/** The kinds to choose from, each with how many I have out of all and a dot for a new one. */
export function kindOptions(rewards: readonly CardReward[]) {
  return KINDS.map(({ value, label }) => {
    const ofKind = rewards.filter((reward) => reward.kind === value);
    return {
      value,
      label,
      detail: `${ofKind.filter((reward) => reward.unlocked).length}/${ofKind.length}`,
      dot: ofKind.some((reward) => reward.isNew),
    };
  });
}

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
  const kind = KINDS.find(({ value }) => value === reward!.kind)!.label;
  return { label: 'Nouvelle récompense !', detail: `${kind} · ${reward!.title}`, count: 1 };
}
