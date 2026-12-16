import type { RatingPlace } from './rating';

/** Where the photo sits on top of the card (#338): the player's choice, as the API names it. */
export type CardLayout = 'PHOTO_RIGHT' | 'PHOTO_CENTER' | 'PHOTO_LEFT';

export const LAYOUTS: readonly CardLayout[] = ['PHOTO_LEFT', 'PHOTO_CENTER', 'PHOTO_RIGHT'];

/** The top of a card, in its world: the app lays the player's photo and position over it. */
export type CardTop = {
  photo: { x: number; y: number; r: number };
  rating: RatingPlace;
  /** The change of the rating since the last time, under it: the middle of its band. */
  trend: { x: number; y: number; half: number; high: number };
  /** The position, under the rating: higher when there is no change above it. */
  position: { x: number; width: number; top: number; bare: number };
};

/** The rating beside the photo (#336): neither touches the other, the frame nor the crest. */
const beside = (side: 1 | -1): CardTop => ({
  photo: { x: 72 * side, y: 141, r: 60 },
  rating: {
    x: -80 * side,
    y: 101,
    high: 76,
    room: 108,
    inside: 54,
    plate: 0.9,
    tall: 0.86,
  },
  trend: { x: -80 * side, y: 168, half: 33, high: 20 },
  position: { x: -80 * side, width: 128, top: 184, bare: 160 },
});

const TOPS: Record<CardLayout, CardTop> = {
  PHOTO_RIGHT: beside(1),
  PHOTO_LEFT: beside(-1),
  // The photo in the middle leaves a narrow column to the rating, which gets smaller.
  PHOTO_CENTER: {
    photo: { x: 0, y: 149, r: 58 },
    rating: { x: -105, y: 93, high: 58, room: 76, inside: 54, plate: 0.7, tall: 0.9 },
    trend: { x: -106, y: 146, half: 31, high: 20 },
    position: { x: -105, width: 84, top: 161, bare: 136 },
  },
};

/** The layout a code stands for; the one every card starts with for an unknown one. */
export const layoutOf = (code: string | null | undefined): CardLayout =>
  code && Object.hasOwn(TOPS, code) ? (code as CardLayout) : 'PHOTO_RIGHT';

export const cardTop = (layout: CardLayout): CardTop => TOPS[layout];
