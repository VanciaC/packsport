import type { ColorToken } from '@/shared/theme';

/**
 * The look of a player card (#304, #300): its background, frame and accent colour, its back and
 * how it is revealed in the new-card ceremony. The player picks the first three among the rewards
 * of their badges; every screen that draws a card builds its skin from the codes the API sends
 * with it, so everyone sees the same card.
 *
 * Colours are theme tokens, never hex values: each skin stays readable in both themes. Class
 * strings are written whole, so Tailwind finds them.
 */
export type CardSkin = {
  background: CardBackgroundLook;
  /** The card itself, both faces. */
  frame: CardFrameLook;
  accent: CardAccent;
  /** The back shown face down in the ceremony. */
  back: {
    /** The lines across it, like the back of a trading card. */
    pattern: 'stripes' | 'none';
    /** The emblem in its middle. */
    emblem: 'trophy' | 'star';
  };
  /** The reveal: stage, halo, rays, sparks and flash. */
  reveal: CardFrameLook['reveal'] & {
    /** The backdrop of the stage, and the text on the light. */
    stage: ColorToken;
  };
};

/** The picture printed on both faces, drawn by `CardBackground`. */
export type CardBackgroundLook = {
  pattern: CardPattern | null;
  /** The colours it is drawn with; with `opacity`, checked against every text of the card. */
  tokens: readonly ColorToken[];
  opacity: number;
};

export type CardPattern =
  'pitch' | 'net' | 'floodlights' | 'jersey' | 'checkers' | 'confetti' | 'aurora';

export type CardFrameLook = {
  /** Background, edge and the fine frame printed inside it. */
  className: string;
  inner: string;
  /** The corners, in px: the shine and the ceremony's halo follow them. */
  radius: number;
  /** The metal of the frame: a halo around the card and a gem in each corner, for the rarest. */
  glow: ColorToken | null;
  gems: ColorToken | null;
  reveal: {
    /** The light: halo, rays, sparks, shockwave, flash, stamp and banner. */
    light: ColorToken;
    /** How many rays turn behind the card (each bar crosses the centre: two rays a bar). */
    rays: number;
    /** How many sparks the burst throws out. */
    sparks: number;
    /** How bright the foil shine sweeping the card once turned over is, 0 to 1. */
    foil: number;
  };
};

/** `text` on the card, `block` behind the overall rating and `onBlock` written on it. */
export type CardAccent = { text: ColorToken; block: ColorToken; onBlock: ColorToken };

/** The codes of the pieces, as the API sends them with a card. */
export type CardLook = {
  background?: string | null;
  frame?: string | null;
  accent?: string | null;
};

const PRINT = 0.12;

export const BACKGROUNDS: Record<string, CardBackgroundLook> = {
  CLASSIC: { pattern: null, tokens: [], opacity: 0 },
  PITCH: { pattern: 'pitch', tokens: ['platinum'], opacity: PRINT },
  NET: { pattern: 'net', tokens: ['silver'], opacity: PRINT },
  FLOODLIGHTS: { pattern: 'floodlights', tokens: ['highlight'], opacity: PRINT },
  JERSEY: { pattern: 'jersey', tokens: ['diamond'], opacity: PRINT },
  CHECKERS: { pattern: 'checkers', tokens: ['silver'], opacity: PRINT },
  CONFETTI: {
    pattern: 'confetti',
    tokens: ['highlight', 'legend', 'diamond', 'platinum', 'bronze'],
    opacity: PRINT,
  },
  AURORA: { pattern: 'aurora', tokens: ['legend', 'diamond', 'platinum'], opacity: PRINT },
};

/** Each metal sharper and brighter than the one before, bronze to legend. */
export const FRAMES: Record<string, CardFrameLook> = {
  // The card of "Mon Pack" as it has been since #281.
  CLASSIC: {
    className: 'border-2 border-highlight/60 bg-surface',
    inner: 'border border-highlight/20',
    radius: 24,
    glow: null,
    gems: null,
    reveal: { light: 'highlight', rays: 12, sparks: 18, foil: 0.55 },
  },
  BRONZE: {
    className: 'border-[3px] border-bronze bg-surface',
    inner: 'border border-bronze/40',
    radius: 24,
    glow: null,
    gems: null,
    reveal: { light: 'bronze', rays: 12, sparks: 18, foil: 0.55 },
  },
  SILVER: {
    className: 'border-[3px] border-silver bg-surface',
    inner: 'border border-silver/40',
    radius: 22,
    glow: null,
    gems: null,
    reveal: { light: 'silver', rays: 12, sparks: 20, foil: 0.6 },
  },
  GOLD: {
    className: 'border-4 border-gold bg-surface',
    inner: 'border-2 border-gold/40',
    radius: 20,
    glow: 'gold',
    gems: null,
    reveal: { light: 'gold', rays: 14, sparks: 22, foil: 0.65 },
  },
  PLATINUM: {
    className: 'border-4 border-platinum bg-surface',
    inner: 'border-2 border-platinum/40',
    radius: 16,
    glow: 'platinum',
    gems: null,
    reveal: { light: 'platinum', rays: 16, sparks: 26, foil: 0.7 },
  },
  DIAMOND: {
    className: 'border-4 border-diamond bg-surface',
    inner: 'border-2 border-diamond/50',
    radius: 10,
    glow: 'diamond',
    gems: 'diamond',
    reveal: { light: 'diamond', rays: 18, sparks: 30, foil: 0.75 },
  },
  LEGEND: {
    className: 'border-4 border-legend bg-surface',
    inner: 'border-2 border-gold/70',
    radius: 24,
    glow: 'legend',
    gems: 'gold',
    reveal: { light: 'legend', rays: 20, sparks: 36, foil: 0.85 },
  },
};

/** A series colour is dark on the light theme and light on the dark one: `surface` reads on it. */
const series = (text: ColorToken): CardAccent => ({ text, block: text, onBlock: 'surface' });

export const ACCENTS: Record<string, CardAccent> = {
  CLASSIC: { text: 'brand', block: 'highlight', onBlock: 'on-highlight' },
  GREEN: series('series-6'),
  BLUE: series('series-1'),
  ORANGE: series('series-4'),
  VIOLET: series('series-2'),
  TEAL: series('series-3'),
  PINK: series('series-5'),
};

/** The piece of that code; the default one for an unknown code (an older app) or none. */
function piece<T>(pieces: Record<string, T>, code: string | null | undefined): T {
  return code && Object.hasOwn(pieces, code) ? pieces[code]! : pieces.CLASSIC!;
}

export function cardSkin(look?: CardLook | null): CardSkin {
  const frame = piece(FRAMES, look?.frame);
  return {
    background: piece(BACKGROUNDS, look?.background),
    frame,
    accent: piece(ACCENTS, look?.accent),
    back: { pattern: 'stripes', emblem: 'trophy' },
    reveal: { ...frame.reveal, stage: 'on-highlight' },
  };
}

export const DEFAULT_SKIN = cardSkin();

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
