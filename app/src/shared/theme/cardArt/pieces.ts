import { mix, WHITE } from './canvas';
import { layoutOf, type CardLayout } from './layout';
import type { CrestBadge } from './crest';
import { FRAMES } from './frames';
import type { EffectName, FrameArt, Palette } from './types';

/**
 * The pieces of a card by the codes the API sends (#300, #317), and what they give put together.
 * No drawing here: the colours of a card are known without a canvas, so the texts laid on it and
 * the tests can read them.
 */

/**
 * The player's colour: it dyes the background, the rating and what is written. The default takes the
 * frame's. The frame keeps its metal whatever the colour or the aura (#325).
 */
export const COLOURS: Record<string, Palette | null> = {
  CLASSIC: null,
  YELLOW: ['#FFD23F', '#FF9F2E'],
  ORANGE: ['#FF8A3A', '#F0342A'],
  RED: ['#FF4D42', '#C9103F'],
  PINK: ['#FF7AC2', '#E0348F'],
  VIOLET: ['#B27BFF', '#6A3BFF'],
  BLUE: ['#6A86FF', '#2B35E0'],
  SKY: ['#8AD4FF', '#3A9BF0'],
  TEAL: ['#4DF0E0', '#129FB8'],
  GREEN: ['#8BE04E', '#2E9E3F'],
  CHALK: ['#EEF2FF', '#95A6D6'],
  GOLD: ['#FFCE4A', '#C9780F', '#FFF0B0'],
  BRONZE: ['#E8A878', '#8E4F2A'],
};

type Light = { fx: EffectName; pal: Palette; myth?: boolean };

/** Where an aura takes its movement and colours: its own, the frame's or the background's. */
export const AURAS: Record<string, Light | 'none' | 'frame' | 'background' | 'team'> = {
  CLASSIC: 'none',
  FRAME: 'frame',
  BACKGROUND: 'background',
  TEAM: 'team',
  SPOTLIGHTS: { fx: 'spots', pal: ['#FFD23F', '#FF9F2E'] },
  DERBY: { fx: 'fire', pal: ['#FF4D42', '#D3124B'] },
  SACRED_GRASS: { fx: 'grass', pal: ['#8BE04E', '#2E9E3F'] },
  COUNTER: { fx: 'speed', pal: ['#3FF0E0', '#1C8DF0'] },
  COLD_BLOOD: { fx: 'frost', pal: ['#9AD8FF', '#4C8DFF'] },
  BIG_NIGHT: { fx: 'stars', pal: ['#6A7BFF', '#3A2BE0'] },
  STOPPAGE_TIME: { fx: 'ecg', pal: ['#B27BFF', '#6A3BFF'] },
  CROWNING: { fx: 'shine', pal: ['#FFCE4A', '#E58A12', '#FFF0B0'] },
  SHINY: { fx: 'foil', pal: ['#7DEBFF', '#B08CFF', '#FF8FD2'] },
  SUPERNOVA: { fx: 'galaxy', pal: ['#FF7AD9', '#8A5BFF', '#FFC64A'], myth: true },
  NUMBER_TEN: { fx: 'genie', pal: ['#7FDCFF', '#3F5BFF', '#FFD76A'], myth: true },
  TIMELESS: { fx: 'laurel', pal: ['#F2C877', '#8E4F22', '#FFF1CF'], myth: true },
  UNBEATEN: { fx: 'caustic', pal: ['#4DFFB8', '#0FA39A', '#E9FFF6'], myth: true },
};

/** What an aura matching the background takes from it. */
export const BACKGROUND_LIGHTS: Record<string, Light> = {
  CLASSIC: { fx: 'none', pal: ['#FFD23F', '#4A63C8'] },
  PITCH: { fx: 'grass', pal: ['#4FE88A', '#12B37A'] },
  NET: { fx: 'impact', pal: ['#C9D1E0', '#8390A8'] },
  CONFETTI: { fx: 'flare', pal: ['#FFD23F', '#FF7AC2'] },
  FLOODLIGHTS: { fx: 'spots', pal: ['#FFD98A', '#F0A030'] },
  JERSEY: { fx: 'speed', pal: ['#6FB4FF', '#2F5BFF'] },
  CHECKERS: { fx: 'shield', pal: ['#A98BFF', '#5B6BFF'] },
  AURORA: { fx: 'foil', pal: ['#4FE8B0', '#7A5BFF'] },
  STANDS: { fx: 'flare', pal: ['#FF7A3A', '#E0243A'] },
  ALBUM: { fx: 'film', pal: ['#E8D5A3', '#8A6536'] },
  TOP_CORNER: { fx: 'impact', pal: ['#7DF09A', '#1FC7A0'] },
  NIGHT_PITCH: { fx: 'grass', pal: ['#4FE88A', '#12B37A'] },
  LEGEND_SKY: { fx: 'stars', pal: ['#8FB8FF', '#5A4BFF'] },
  STAR_BIRTH: { fx: 'galaxy', pal: ['#FF7AD9', '#8A5BFF', '#FFC64A'], myth: true },
  GRAND_FINAL: { fx: 'shine', pal: ['#FFD76A', '#3F6BFF'], myth: true },
  ETERNAL_SHIRTS: { fx: 'laurel', pal: ['#F2C877', '#8E4F22', '#FFF1CF'], myth: true },
  CHAMPIONS_TUNNEL: { fx: 'caustic', pal: ['#4DFFB8', '#0FA39A', '#E9FFF6'], myth: true },
};

/** A look as the API sends it: an unknown code (a newer server) falls back on the default piece. */
export type ArtLook = {
  background?: string | null;
  frame?: string | null;
  accent?: string | null;
  aura?: string | null;
  ratingShape?: string | null;
  ratingStyle?: string | null;
  ratingNumber?: string | null;
  settings?: {
    opacity?: number;
    veil?: boolean;
    crest?: boolean;
    animated?: boolean;
    shirtNumber?: number;
    teamColour1?: string;
    teamColour2?: string;
    frameDyed?: boolean;
    trend?: boolean;
    layout?: string;
  } | null;
};

/** The settings of a card nobody touched, as on the server. */
export const DEFAULT_SETTINGS = {
  opacity: 90,
  veil: true,
  crest: true,
  animated: true,
  shirtNumber: 10,
  teamColour1: '#4F8BFF',
  teamColour2: '#FF3B5C',
  frameDyed: false,
  trend: true,
  layout: 'PHOTO_RIGHT' as CardLayout,
};

/** The shirt colours offered for the team's aura. */
export const SHIRT_COLOURS = [
  { name: 'Bleu', value: '#4F8BFF' },
  { name: 'Rouge', value: '#FF3B5C' },
  { name: 'Bleu ciel', value: '#8AD4FF' },
  { name: 'Turquoise', value: '#2FD6C8' },
  { name: 'Vert', value: '#2EBD59' },
  { name: 'Citron', value: '#C4EB45' },
  { name: 'Jaune', value: '#FFD23F' },
  { name: 'Orange', value: '#FF8A2E' },
  { name: 'Rose', value: '#FF7AC2' },
  { name: 'Violet', value: '#9A63FF' },
  { name: 'Bordeaux', value: '#9E1F45' },
  { name: 'Marine', value: '#2B3FA8' },
  { name: 'Blanc', value: '#FFFFFF' },
  { name: 'Gris', value: '#7C87A6' },
];

/** The pieces of each mythic set: its frame and its aura share their code. */
export const MYTHIC_SETS = [
  { code: 'SUPERNOVA', background: 'STAR_BIRTH' },
  { code: 'NUMBER_TEN', background: 'GRAND_FINAL' },
  { code: 'TIMELESS', background: 'ETERNAL_SHIRTS' },
  { code: 'UNBEATEN', background: 'CHAMPIONS_TUNNEL' },
];

/** The mythic set each mythic background belongs to: the code of its frame and of its aura. */
const SET_OF: Record<string, string> = Object.fromEntries(
  MYTHIC_SETS.map(({ code, background }) => [background, code]),
);

/** Everything the painter needs to know about one card. */
export type CardArt = {
  /** Same key, same drawing. */
  key: string;
  frameCode: string;
  frame: FrameArt;
  background: string;
  /** What the background, the rating and the texts are coloured with. */
  palette: Palette;
  /** The frame and the crest forged in it: its own colours (#325), or mine if I dye it (#336). */
  metal: Palette;
  /** The light around the card, its only piece in the aura's colours (#325). */
  glow: Palette;
  fx: EffectName;
  /** The colours of the background: null for its own. */
  tint: Palette | null;
  dyed: boolean;
  /** The aura is mythic: its colours turn into one another. */
  turning: boolean;
  mythic: boolean;
  /** The effect around a mythic rating. */
  ratingFx: EffectName | null;
  ratingShape: string;
  ratingStyle: string;
  ratingNumber: string;
  opacity: number;
  veil: boolean;
  shirtNumber: number;
  /** Where the photo and the rating sit (#338). */
  layout: CardLayout;
  /** Null without a badge as the title, or when the player hides it. */
  crest: CrestBadge | null;
};

const known = <T>(pieces: Record<string, T>, code: string | null | undefined): string =>
  code && Object.hasOwn(pieces, code) ? code : 'CLASSIC';

export function cardArt(look?: ArtLook | null, badge?: CrestBadge | null): CardArt {
  const frameCode = known(FRAMES, look?.frame);
  const frame = FRAMES[frameCode];
  const background = known(BACKGROUND_LIGHTS, look?.background);
  const behind = BACKGROUND_LIGHTS[background];
  const auraCode = known(AURAS, look?.aura);
  const aura = AURAS[auraCode];
  const colour = COLOURS[known(COLOURS, look?.accent)];
  const settings = { ...DEFAULT_SETTINGS, ...look?.settings };
  const own = aura === 'none' || aura === 'frame';
  const light: Light =
    aura === 'background'
      ? behind
      : aura === 'team'
        ? {
            fx: 'flare',
            pal: [settings.teamColour1, settings.teamColour2],
          }
        : typeof aura === 'string'
          ? frame
            ? { fx: aura === 'none' ? 'none' : frame.fx, pal: frame.pal }
            : behind
          : aura;
  const palette = colour ?? frame.pal;
  const set = frame.myth ? frameCode : (SET_OF[background] ?? (isMythic(aura) ? auraCode : null));
  // A mythic background keeps its colours next to the pieces of its set.
  const atHome =
    !colour &&
    behind.myth &&
    (aura === 'background' ||
      auraCode === SET_OF[background] ||
      (own && frameCode === SET_OF[background]));
  const mythic = set !== null || badge?.tier === 'MYTHIC';
  const crest = settings.crest ? (badge ?? null) : null;
  const tint = atHome ? null : palette;
  return {
    key: JSON.stringify([look, crest]),
    frameCode,
    frame,
    background,
    palette,
    metal: (settings.frameDyed && colour) || frame.pal,
    // An aura matching the background is in the colours the background is seen in.
    glow: aura === 'background' ? (tint ?? behind.pal) : light.pal,
    fx: light.fx,
    tint,
    dyed: !!colour,
    turning: isMythic(aura),
    mythic,
    ratingFx: set ? (AURAS[set] as Light).fx : null,
    ratingShape: look?.ratingShape ?? 'CLASSIC',
    ratingStyle: look?.ratingStyle ?? 'CLASSIC',
    ratingNumber: look?.ratingNumber ?? 'CLASSIC',
    opacity: settings.opacity / 100,
    veil: settings.veil,
    shirtNumber: settings.shirtNumber,
    layout: layoutOf(settings.layout),
    crest,
  };
}

/**
 * The colour of a frame on its own, to ring a photo (#331): its light metal on the night theme, its
 * dark one on the light theme, so it stands out on both. Dyed like the frame (#336).
 */
export const frameColour = (look: ArtLook | null | undefined, scheme: 'light' | 'dark'): string =>
  cardArt(look).metal[scheme === 'dark' ? 0 : 1];

/** Where the crest sits: on the top edge, where the outline is at its middle. */
export const crestHeight = (F: FrameArt) =>
  F.cy ?? Math.min(...F.o.filter(([x]) => x < 60).map(([, y]) => y)) + (F.myth ? 26 : 16);

/** How far above its place the crest goes, by level: the feats have the highest stars. */
const crestReach = (tier: string | null) => (tier === 'MYTHIC' ? 102 : tier === 'LEGEND' ? 82 : 50);

export type CardBox = { left: number; top: number; width: number; height: number };

/**
 * The room a card takes on a page, in its world: its whole outline and its crest. The widest
 * points may go a little into the page's margins, so the ratings stay large; the aura is let over.
 */
export function cardBox({ frame: F, crest }: CardArt): CardBox {
  const across = Math.max(...F.o.map((point) => point[point.length - 2]), F.reach ?? 0);
  const heights = F.o.map((point) => point[point.length - 1]);
  const half = Math.max(200, across * 0.9);
  const top = Math.min(
    ...heights,
    crestHeight(F) - (crest ? crestReach(crest.tier) : F.num || F.board ? 40 : 0),
  );
  return {
    left: -half,
    top: top - 10,
    width: 2 * half,
    height: Math.max(...heights) + 14 - (top - 10),
  };
}

function isMythic(aura: Light | string): boolean {
  return typeof aura === 'object' && !!aura.myth;
}

/** The colours of what is written on the card, in its palette: light enough for its dark ground. */
export type CardInk = {
  text: string;
  block: string;
  onBlock: string;
  /** The back's ground near its foot, which the list there fades into. */
  back: string;
};

export function cardInk(art: CardArt): CardInk {
  const [main] = art.palette;
  return {
    text: mix(main, WHITE, 0.5),
    block: mix(main, WHITE, 0.4),
    onBlock: ON_BAND,
    back: mix(main, BACK_GROUND, 0.88),
  };
}

/** The brightest a background may be under the texts: they all pass 4.5:1 on it. */
export const BRIGHTEST_GROUND = '#40445A';

const BACK_GROUND = '#04050E';

/** Written on the light band of the title. */
const ON_BAND = '#0B1230';
