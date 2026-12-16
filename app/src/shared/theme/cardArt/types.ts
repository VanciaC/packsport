/**
 * The names shared by every drawing of the card (#317). They are short on purpose, as in a score:
 * `c` the canvas, `t` the time in seconds, `p` the palette, `F` the frame, `R` its plate, `k` a
 * strength, `x`/`y` in the card's world (see canvas.ts).
 */
export type Ctx = CanvasRenderingContext2D;

/** Two or three colours, the main one first. */
export type Palette = string[];

/** `[x, y]`, or `[cx, cy, x, y]` for a rounded step (see `curve`). */
export type Point = number[];

/** A point of an outline, and the direction out of the card: `[x, y, dx, dy]`. */
export type EdgePoint = [number, number, number, number];

export type Drawer = (c: Ctx, t: number, p: Palette) => void;

export type FrameArt = {
  /** The effect and the colours an aura matching the frame takes. */
  fx: EffectName;
  pal: Palette;
  /** The right half of the outline, from the top down, mirrored when drawn; `in` is the window. */
  o: Point[];
  in: Point[];
  /** How rounded the corners are, when not the usual. */
  r?: number;
  /** One of the four mythic sets. */
  myth?: number;
  /** Where the crest sits, when not on the top edge. */
  cy?: number;
  /** How far from the middle its decorations go, when further than the outline. */
  reach?: number;
  /** Goal posts: a lighter metal. */
  post?: number;
  /** A flat edge, without the relief of a metal (#325). */
  plain?: number;
  /** No light runs along the edge. */
  calm?: number;
  /** The fourth official's board replaces a missing crest. */
  board?: number;
  /** The player's shirt number replaces a missing crest. */
  num?: string;
  sheen?: number;
  /** What is in front of the card shows even when it is still. */
  keep?: number;
  /** Printed on the metal; `over` sticks out of it. */
  deco?: (c: Ctx, g: CanvasGradient, p: Palette) => void;
  over?: (c: Ctx, g: CanvasGradient, p: Palette) => void;
  back?: Drawer;
  front?: Drawer;
  glow?: Drawer;
};

/** What is drawn once for a frame, a palette and a size: the metal, and the masks of its aura. */
export type Plate = {
  /** The metal, without and with its shadow. */
  M: HTMLCanvasElement;
  Z: HTMLCanvasElement;
  /** The blurred silhouette: close to the card, wide, and where any aura has faded out. */
  A: HTMLCanvasElement;
  B: HTMLCanvasElement;
  D: HTMLCanvasElement;
  band: Path2D;
  path: Path2D;
  length: number;
};

export type EffectName =
  | 'none'
  | 'halo'
  | 'film'
  | 'shine'
  | 'fire'
  | 'hex'
  | 'spots'
  | 'impact'
  | 'plume'
  | 'shield'
  | 'galaxy'
  | 'genie'
  | 'laurel'
  | 'caustic'
  | 'speed'
  | 'foil'
  | 'grass'
  | 'stars'
  | 'flare'
  | 'frost'
  | 'ecg';

export type Effect = {
  /** The matter that also runs through the metal, and how strong. */
  band?: number[];
  /** Behind the card, then in front of it. */
  b?: (c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) => void;
  f?: (c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate) => void;
};

/** A background; `f.col` is the card's main colour. */
export type BackgroundArt = {
  myth?: number;
  draw: (c: Ctx, t: number, f: FrameArt & { col: string }) => void;
};
