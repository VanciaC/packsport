import type { ColorToken } from '@/shared/theme';

/**
 * The look of a player card (#304): its frame, its back and how it is revealed in the new-card
 * ceremony. "Mon Pack" and the ceremony draw the same card from it, so a new skin (unlocked by
 * badges in #300, paid banners later) brings both its card and its own reveal.
 *
 * Colours are theme tokens, never hex values: each skin stays readable in both themes. Class
 * strings are written whole, so Tailwind finds them.
 */
export type CardSkin = {
  id: CardSkinId;
  /** What the player sees when choosing it. */
  name: string;
  /** The card itself, both faces. */
  frame: {
    /** Background, edge and the fine frame printed inside it. */
    className: string;
    inner: string;
    /** The corners, in px: the shine and the ceremony's halo follow them. */
    radius: number;
  };
  /** The back shown face down in the ceremony. */
  back: {
    /** The lines across it, like the back of a trading card. */
    pattern: 'stripes' | 'none';
    /** The emblem in its middle. */
    emblem: 'trophy' | 'star';
  };
  /** The reveal: stage, halo, rays, sparks and flash. */
  reveal: {
    /** The light: halo, rays, sparks, shockwave, flash, stamp and banner. */
    light: ColorToken;
    /** The backdrop of the stage, and the text on the light. */
    stage: ColorToken;
    /** How many rays turn behind the card (each bar crosses the centre: two rays a bar). */
    rays: number;
    /** How many sparks the burst throws out. */
    sparks: number;
    /** How bright the foil shine sweeping the card once turned over is, 0 to 1. */
    foil: number;
  };
};

export type CardSkinId = 'classic';

/** The card of "Mon Pack" as it has been since #281: the only skin until #300. */
const CLASSIC: CardSkin = {
  id: 'classic',
  name: 'Classique',
  frame: {
    className: 'border-2 border-highlight/60 bg-surface',
    inner: 'border border-highlight/20',
    radius: 24,
  },
  back: { pattern: 'stripes', emblem: 'trophy' },
  reveal: { light: 'highlight', stage: 'on-highlight', rays: 12, sparks: 18, foil: 0.55 },
};

export const CARD_SKINS: Record<CardSkinId, CardSkin> = { classic: CLASSIC };

export const DEFAULT_SKIN = CLASSIC;

/** The skin of that id; the default one for an unknown id (a skin withdrawn, an older app). */
export function cardSkin(id: string | null | undefined): CardSkin {
  return (
    (id && Object.hasOwn(CARD_SKINS, id) ? CARD_SKINS[id as CardSkinId] : undefined) ?? DEFAULT_SKIN
  );
}

export type Spark = { x: number; y: number; size: number };

/**
 * Where the sparks of the burst fly to: evenly around the card, every other one nearer so the
 * ring looks alive, every third one bigger.
 */
export function sparks(count: number): Spark[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count;
    const distance = index % 2 === 0 ? 200 : 150;
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      size: index % 3 === 0 ? 12 : 7,
    };
  });
}

/** The angle of each bar of light, in degrees: spread over half a turn, as each crosses the centre. */
export function rayAngles(bars: number): number[] {
  return Array.from({ length: bars }, (_, index) => (index * 180) / bars);
}
