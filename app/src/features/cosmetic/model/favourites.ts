/** The favourites of the card editor (US-67, #320), without React. */

import type { CardReward, MyCardLook, RewardKind } from './cardRewards';
import { same, type CardTitle, type Draft } from './editor';

/** How many cards the API keeps for me. */
export const FAVOURITES_MAX = 12;

export type FavouriteCard = {
  id: string;
  look: MyCardLook;
  /** The title as it was kept: null for none. I may have lost its badge since. */
  titleCode: string | null;
};

export type LikedPiece = { kind: RewardKind; code: string };

/** Both latest first. */
export type Favourites = { cards: FavouriteCard[]; pieces: LikedPiece[] };

/** The order of the liked pieces in the tab, the same as the categories'. */
const KINDS: { kind: RewardKind; label: string }[] = [
  { kind: 'FRAME', label: 'Cadres' },
  { kind: 'BACKGROUND', label: 'Fonds' },
  { kind: 'AURA', label: 'Auras' },
  { kind: 'ACCENT', label: 'Couleurs' },
  { kind: 'RATING_NUMBER', label: 'Chiffres de note' },
  { kind: 'RATING_SHAPE', label: 'Formes de note' },
  { kind: 'RATING_STYLE', label: 'Styles de note' },
];

/** The card a favourite gives, without its title when I no longer have it. */
export function favouriteDraft(card: FavouriteCard, titles: readonly CardTitle[]): Draft {
  const title = titles.find((each) => each.value === card.titleCode);
  return {
    look: card.look,
    title: title
      ? { value: title.value, title: title.title, tier: title.tier, family: title.family }
      : null,
  };
}

/** The favourite that is the card I am composing, if I keep it already. */
export function keptAs(
  draft: Draft,
  cards: readonly FavouriteCard[],
  titles: readonly CardTitle[],
): FavouriteCard | null {
  return cards.find((card) => same(favouriteDraft(card, titles), draft)) ?? null;
}

export const isLiked = (pieces: readonly LikedPiece[], { kind, code }: LikedPiece): boolean =>
  pieces.some((piece) => piece.kind === kind && piece.code === code);

/** The liked pieces as rewards of the catalogue, kind by kind, without the kinds I like none of. */
export function likedGroups(
  pieces: readonly LikedPiece[],
  rewards: readonly CardReward[],
): { kind: RewardKind; label: string; rewards: CardReward[] }[] {
  return KINDS.map(({ kind, label }) => ({
    kind,
    label,
    rewards: pieces.flatMap((piece) =>
      piece.kind === kind
        ? rewards.filter((reward) => reward.kind === kind && reward.code === piece.code)
        : [],
    ),
  })).filter((group) => group.rewards.length > 0);
}
