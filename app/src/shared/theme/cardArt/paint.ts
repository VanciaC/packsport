import { BACKGROUNDS } from './backgrounds';
import {
  alpha,
  channels,
  dot,
  holoGradient,
  ink,
  lerp,
  line,
  memo,
  mix,
  NAVY,
  newCanvas,
  ORIGIN_X,
  ORIGIN_Y,
  path,
  perimeter,
  shape,
  WHITE,
  WORLD_H,
  WORLD_W,
} from './canvas';
import { crest } from './crest';
import { EFFECTS } from './effects';
import { BRIGHTEST_GROUND, cardInk, crestHeight, type CardArt } from './pieces';
import { cardTop, type CardTop } from './layout';
import { FIGURES } from './number';
import { rating, type RatingPlace } from './rating';
import { aura } from './shader';
import { SHADER_H, SHADER_W } from './matter.glsl';
import type { Ctx, FrameArt, Palette, Plate } from './types';

/** When a still card is painted: a moment where every movement shows well. */
const STILL_AT = 1.4;

/**
 * A card in a list (#331), under 100 px wide: the photo and the rating fill it, its texts could not
 * be read.
 */
const MINI = {
  photo: { x: 0, y: 318, r: 108 },
  rating: { x: -76, y: 122, high: 100, room: 112, inside: 54, plate: 1.18, tall: 1 },
};
/** Where the title sits, in the card's world: the app lays the player's over it. */
export const BAND = { top: 294, bottom: 326, half: 97 };

/** A very dark shade of a colour, for the ground of the card. */
const ground = (hex: string, k: number) =>
  `rgb(${channels(hex).map((x, i) => Math.round(x * k + [4, 5, 14][i]))})`;

const dark = (hex: string, k: number) =>
  '#' +
  channels(hex)
    .map((x, i) =>
      Math.min(255, Math.round(x * k + [3, 4, 12][i]))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

/** The metal of a frame and the masks its aura is cut with, drawn once per size and palette. */
function plate(art: CardArt, s: number): Plate {
  const { frame: F, metal: p } = art;
  return memo(`plate ${art.frameCode} ${s} ${p}`, () => {
    const layer = (): [HTMLCanvasElement, Ctx] => {
      const canvas = newCanvas(Math.floor(WORLD_W * s), Math.floor(WORLD_H * s));
      const c = canvas.getContext('2d')!;
      c.scale(s, s);
      c.translate(ORIGIN_X, ORIGIN_Y);
      c.lineJoin = 'round';
      return [canvas, c];
    };
    const [M, c] = layer();
    const outline = shape(F.o, F.r ?? (F.post ? 16 : 9));
    const inner = shape(F.in, 12);
    const band = new Path2D();
    band.addPath(outline);
    band.addPath(inner);
    const last = p[p.length - 1];
    const second = p[1 % p.length];
    const metal = c.createLinearGradient(-190, -40, 190, 620);
    metal.addColorStop(0, mix(p[0], WHITE, 0.75));
    metal.addColorStop(0.16, p[0]);
    metal.addColorStop(0.4, p.length > 1 ? second : mix(p[0], NAVY, 0.35));
    metal.addColorStop(0.52, mix(p[0], WHITE, 0.6));
    metal.addColorStop(0.64, p[0]);
    metal.addColorStop(0.85, last);
    metal.addColorStop(1, mix(last, WHITE, 0.6));
    const rim = F.plain ? p[0] : metal;
    F.over?.(c, metal, p);
    const body = c.createLinearGradient(0, -60, 0, 620);
    body.addColorStop(0, dark(second, F.post ? 0.8 : 0.58));
    body.addColorStop(0.5, dark(second, F.post ? 0.5 : 0.2));
    body.addColorStop(1, dark(second, F.post ? 0.75 : 0.5));
    c.fillStyle = body;
    c.fill(band, 'evenodd');
    c.save();
    c.clip(band, 'evenodd');
    F.deco?.(c, metal, p);
    c.restore();
    line(c, outline, F.plain ? 3 : 5, rim);
    if (F.r !== 0 && !F.plain) line(c, shape(F.o, 8, 0.974, 0.982), 1.3, 'rgba(255,255,255,.35)');
    if (!F.plain) line(c, inner, 3, metal);

    const [Z, z] = layer();
    z.setTransform(1, 0, 0, 1, 0, 0);
    z.shadowColor = 'rgba(2,4,14,.7)';
    z.shadowBlur = 14 * s;
    z.shadowOffsetY = 6 * s;
    z.drawImage(M, 0, 0);

    // The masks: only the shadow is kept, its shape is drawn far out of the canvas.
    const q = SHADER_W / WORLD_W;
    const FAR = 4000;
    const mask = (draw: (c: Ctx) => void) => {
      const canvas = newCanvas(SHADER_W, SHADER_H);
      const m = canvas.getContext('2d')!;
      m.shadowColor = '#000000';
      m.shadowOffsetX = FAR;
      draw(m);
      return canvas;
    };
    const silhouette = (m: Ctx, blur: number, kx: number, ky: number) => {
      m.shadowBlur = blur * q;
      m.setTransform(q, 0, 0, q, ORIGIN_X * q - FAR, ORIGIN_Y * q);
      m.fill(shape(F.o, F.r ?? 9, kx, ky));
    };
    const A = mask((m) =>
      [34, 20, 26].forEach((blur) => silhouette(m, blur * (F.myth ? 1.25 : 1), 1.03, 1.02)),
    );
    const B = mask((m) => {
      silhouette(m, 78, 1.1, 1.1 * 0.98);
      silhouette(m, 50, 1.06, 1.06 * 0.98);
    });
    const thick = newCanvas(SHADER_W, SHADER_H);
    const w = thick.getContext('2d')!;
    w.setTransform(q, 0, 0, q, ORIGIN_X * q, ORIGIN_Y * q);
    w.lineJoin = 'round';
    w.lineWidth = F.myth ? 58 : 64;
    w.fill(outline);
    w.stroke(outline);
    const D = mask((m) =>
      [58, 40].forEach((blur) => {
        m.shadowBlur = blur * q;
        m.drawImage(thick, -FAR, 0);
      }),
    );
    return { M, Z, A, B, D, band, path: outline, length: perimeter(F.o) };
  });
}

/** A canvas kept to compose a layer apart, as large as the one being painted. */
const scratch = (name: string, like: HTMLCanvasElement): Ctx => {
  const canvas = memo(`scratch ${name}`, () => newCanvas(1, 1));
  if (canvas.width !== like.width || canvas.height !== like.height) {
    canvas.width = like.width;
    canvas.height = like.height;
  }
  const c = canvas.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.clearRect(0, 0, canvas.width, canvas.height);
  return c;
};

/** Sizes the canvas to `s` pixels per unit of the card's world, empties it and centres it. */
function ready(canvas: HTMLCanvasElement, s: number): Ctx {
  const width = Math.floor(WORLD_W * s);
  const height = Math.floor(WORLD_H * s);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const c = canvas.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, width, height);
  c.setTransform(s, 0, 0, s, ORIGIN_X * s, ORIGIN_Y * s);
  return c;
}

const place = (c: Ctx, image: HTMLCanvasElement) =>
  c.drawImage(image, -ORIGIN_X, -ORIGIN_Y, WORLD_W, WORLD_H);

/** A mythic aura's colours turn into one another. */
const turned = (art: CardArt, t: number): Palette =>
  art.turning
    ? art.glow.map((colour, i) =>
        mix(colour, art.glow[(i + 1) % art.glow.length], 0.35 - 0.35 * Math.cos(t * 0.9 + i)),
      )
    : art.glow;

const effectOf = (art: CardArt, live: boolean) =>
  // A still card keeps a soft halo: a frozen flame or wave looks broken.
  EFFECTS[art.fx === 'none' ? 'none' : live ? art.fx : 'halo'];

/**
 * Under the texts: the aura, what stands behind the card, and its background with its veil.
 * `band`: there is a title to lay a band under; null for a sample, without any text.
 */
function under(
  c: Ctx,
  art: CardArt,
  s: number,
  t: number,
  live: boolean,
  band: boolean | null,
  photo: CardTop['photo'],
  shade: Shade | null = null,
) {
  const { frame: F, palette: p } = art;
  const R = plate(art, s);
  const time = live ? t : STILL_AT;
  ink.dyed = art.dyed;
  ink.tint = null;
  if (art.fx !== 'none') {
    c.save();
    c.translate(0, 262);
    c.scale(1, 1.55);
    const glow = live ? (F.myth ? 0.5 : 0.34) + 0.06 * Math.sin(t * 1.5) : 0.16;
    dot(c, 0, 0, 248, art.glow[0], glow);
    c.restore();
    // Composed apart, then cut where the outline's light ends: an aura never shows an edge.
    const layer = scratch('aura', c.canvas);
    layer.setTransform(s, 0, 0, s, ORIGIN_X * s, ORIGIN_Y * s);
    layer.save();
    effectOf(art, live).b?.(layer, time, live ? turned(art, t) : art.glow, F, R, 1);
    layer.restore();
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.globalAlpha = 1;
    layer.globalCompositeOperation = 'destination-in';
    layer.drawImage(R.D, 0, 0, c.canvas.width, c.canvas.height);
    place(c, layer.canvas);
  }
  F.back?.(c, time, art.metal);

  c.save();
  c.clip(shape(F.in, 12, 1.01, 1.006));
  const floor = c.createRadialGradient(0, 150, 20, 0, 260, 430);
  floor.addColorStop(0, ground(p[0], 0.34));
  floor.addColorStop(1, ground(p[1 % p.length], 0.09));
  c.fillStyle = floor;
  c.fillRect(-200, -20, 400, 680);
  c.globalAlpha = art.opacity;
  ink.tint = art.tint;
  BACKGROUNDS[art.background].draw(c, live ? t : 1.9, { ...F, col: p[0] });
  ink.tint = null;
  c.globalAlpha = 1;
  if (art.veil && band !== null) {
    const veil = c.createLinearGradient(0, 170, 0, 560);
    veil.addColorStop(0, 'rgba(5,8,24,0)');
    veil.addColorStop(0.28, 'rgba(5,8,24,.72)');
    veil.addColorStop(1, 'rgba(5,8,24,.84)');
    c.fillStyle = veil;
    c.fillRect(-200, 160, 400, 480);
  }
  if (band !== null) {
    // Veil or not, nothing under the texts is brighter than what they can be read on. What is
    // darker stays as it is.
    c.globalCompositeOperation = 'darken';
    const cap = c.createLinearGradient(0, 215, 0, 262);
    cap.addColorStop(0, alpha(BRIGHTEST_GROUND, 0));
    cap.addColorStop(1, BRIGHTEST_GROUND);
    c.fillStyle = cap;
    c.fillRect(-200, 215, 400, 425);
  }
  if (shade) {
    // What is written up there has no veil behind it: a soft shadow of its own.
    c.translate(shade.x, shade.y);
    c.scale(shade.rx, shade.ry);
    const soft = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    soft.addColorStop(0, 'rgba(5,8,24,.85)');
    soft.addColorStop(0.55, 'rgba(5,8,24,.7)');
    soft.addColorStop(1, 'rgba(5,8,24,0)');
    c.fillStyle = soft;
    c.fillRect(-1, -1, 2, 2);
  }
  c.restore();
  if (band !== null) portrait(c, art, band, photo);
}

type Shade = { x: number; y: number; rx: number; ry: number };

/** The light of the bands and of the photo's ring, in the card's colour. */
function bandLight(c: Ctx, art: CardArt, x: number, width: number) {
  if (art.mythic) return holoGradient(c, x, 0, x + width, 60, 0);
  const g = c.createLinearGradient(x, 0, x + width, 0);
  g.addColorStop(0, mix(art.palette[0], WHITE, 0.75));
  g.addColorStop(1, mix(art.palette[0], WHITE, 0.4));
  return g;
}

/** An arrow going up (#336), around 0: the change of the rating, on the card and in its legend. */
export const ARROW = 'M0 -5.5L6.2 5L0 2L-6.2 5Z';

/** How much the rating went up or down (#336), on a band like the title's. */
function trendBand(c: Ctx, art: CardArt, { up, text }: TrendMark) {
  const { x: middle, y, half, high } = cardTop(art.layout).trend;
  const top = y - high / 2;
  const left = middle - half;
  const right = middle + half;
  c.save();
  c.shadowColor = 'rgba(3,5,16,.8)';
  c.shadowBlur = 7;
  c.fillStyle = bandLight(c, art, left, 2 * half);
  c.fill(path(`M${left + 4} ${top}H${right + 4}L${right - 4} ${top + high}H${left - 4}Z`));
  c.shadowColor = 'transparent';
  c.fillStyle = cardInk(art).onBlock;
  c.font = `20px ${FIGURES}`;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  // The arrow and the number together in the middle.
  const x = middle - (c.measureText(text).width + 19) / 2;
  c.fillText(text, x + 19, y + 6.5);
  c.translate(x + 7, y);
  if (!up) c.scale(1, -1);
  c.fill(path(ARROW));
  c.restore();
}

/** The change of the rating since the last time, as it is written. */
export type TrendMark = { up: boolean; text: string };

/** How far the card sways at time `t`, in degrees: alive, and its ratings still easy to read. */
export const swayAt = (t: number) => ({ x: Math.cos(t * 0.6) * 2, y: Math.sin(t * 0.8) * 3.5 });

/** The ring around the photo and the band under the title. */
function portrait(c: Ctx, art: CardArt, band: boolean, photo: CardTop['photo']) {
  c.save();
  c.shadowColor = 'rgba(3,5,16,.85)';
  c.shadowBlur = 7;
  c.fillStyle = NAVY;
  c.lineWidth = art.mythic ? 6 : 5;
  c.strokeStyle = bandLight(c, art, photo.x - photo.r, photo.r * 2);
  c.beginPath();
  c.arc(photo.x, photo.y, photo.r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  if (band) {
    c.fillStyle = bandLight(c, art, -BAND.half, BAND.half * 2);
    c.fill(
      path(
        `M${5 - BAND.half} ${BAND.top}H${BAND.half + 5}L${BAND.half - 5} ${BAND.bottom}H${-BAND.half - 5}Z`,
      ),
    );
  }
  c.restore();
}

/** Over the texts: the metal, the light on it, what passes in front, the crest and the rating. */
function over(
  c: Ctx,
  art: CardArt,
  s: number,
  t: number,
  live: boolean,
  value: string,
  ratingPlace: RatingPlace,
  trend: TrendMark | null = null,
) {
  const { frame: F, metal: p } = art;
  const R = plate(art, s);
  const time = live ? t : STILL_AT;
  const effect = effectOf(art, live);
  const colours = turned(art, t);
  ink.dyed = art.dyed;
  ink.tint = null;
  place(c, R.Z);
  if (art.mythic) {
    const inner = shape(F.in, 12);
    const holo = holoGradient(c, -160, 0, 160, 560, time);
    c.save();
    c.lineJoin = 'round';
    c.globalAlpha = 0.3;
    line(c, inner, 10, holo);
    c.globalAlpha = 1;
    line(c, inner, 3.5, holo);
    c.restore();
  }
  // The effect runs through the metal too, in the metal's colours.
  if (live && effect.band) {
    const [matter, strength] = effect.band;
    aura(c, matter, t, art.fx === 'frost' ? FROST : p, R.M, strength);
  }
  if (F.glow && (live || F.board)) {
    c.save();
    c.clip(R.band, 'evenodd');
    c.globalCompositeOperation = 'lighter';
    F.glow(c, time, p);
    c.restore();
  }
  if (live && art.fx !== 'none') {
    if (!F.calm) runningLights(c, F, R, p[0], t);
    reflection(c, art, R, t);
  }
  if (live || F.keep) F.front?.(c, time, p);
  if (live) {
    c.save();
    effect.f?.(c, t, colours, F, R);
    c.restore();
    ink.tint = null;
  }
  crest(c, F, art.crest, art.shirtNumber, p, crestHeight(F), time, live);
  if (trend) trendBand(c, art, trend);
  const sway = swayAt(t);
  rating(
    c,
    art,
    value,
    t,
    live,
    ratingPlace,
    live ? { x: sway.y * 0.9, y: -sway.x * 0.8 } : undefined,
  );
}

const FROST: Palette = [WHITE, '#CFEBFF', '#CFEBFF'];

/** Two lines of light run along the edge. */
function runningLights(c: Ctx, F: FrameArt, R: Plate, main: string, t: number) {
  const half = R.length / 2;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  for (const [width, colour, length] of [
    [13, alpha(main, 0.28), 70],
    [6, alpha(mix(main, WHITE, 0.4), 0.7), 56],
    [2.5, WHITE, 44],
  ] as const) {
    c.setLineDash([length, half - length]);
    c.lineDashOffset = -((t * (F.myth ? 240 : 165)) % half) - (70 - length) / 2;
    line(c, R.path, width, colour);
  }
  c.restore();
}

/** A reflection slides over the relief of the metal. */
function reflection(c: Ctx, art: CardArt, R: Plate, t: number) {
  const layer = scratch('shine', c.canvas);
  const { width, height } = layer.canvas;
  const x = lerp(-width * 0.9, width * 1.3, (t * 0.16) % 1);
  const light = layer.createLinearGradient(x, 0, x + width * 0.5, height * 0.22);
  const p = art.fx === 'foil' ? art.metal.map((colour) => mix(colour, NAVY, 0.35)) : art.metal;
  light.addColorStop(0, 'rgba(255,255,255,0)');
  p.forEach((colour, i) =>
    light.addColorStop(0.3 + (0.36 * i) / Math.max(1, p.length - 1), alpha(colour, 0.85)),
  );
  light.addColorStop(0.48, 'rgba(255,255,255,.75)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  layer.fillStyle = light;
  layer.fillRect(0, 0, width, height);
  layer.globalCompositeOperation = 'destination-in';
  layer.drawImage(R.M, 0, 0);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = art.frame.sheen ?? 0.75;
  place(c, layer.canvas);
  c.restore();
}

/**
 * One painting of a card at time `t` (in seconds), on the two canvases its texts stand between.
 * `live` false paints it still, without its moving parts. Gives false when a part of it was not
 * ready (see `onMatterReady`): a still card has to be painted again.
 */
export function paintCard(
  canvases: { under: HTMLCanvasElement; over: HTMLCanvasElement },
  art: CardArt,
  {
    scale,
    t,
    live,
    value,
    band,
    trend,
    position,
  }: {
    scale: number;
    t: number;
    live: boolean;
    value: string;
    band: boolean;
    trend: TrendMark | null;
    /** The position is written under the rating. */
    position: boolean;
  },
): boolean {
  ink.frame++;
  ink.missing = false;
  const top = cardTop(art.layout);
  const { x, width } = top.position;
  const rx = width * 0.6;
  const shade = trend
    ? { x, y: top.trend.y + 15, rx, ry: 46 }
    : position
      ? { x, y: top.position.bare + 12, rx, ry: 30 }
      : null;
  under(ready(canvases.under, scale), art, scale, t, live, band, top.photo, shade);
  over(ready(canvases.over, scale), art, scale, t, live, value, top.rating, trend);
  return !ink.missing;
}

/** What a small card shows of its player. */
export type SampleFace = {
  name: string;
  /** The overall rating, as it is written. */
  value: string;
  title: string | null;
  photo: HTMLImageElement | null;
  /** In a list (#331): no text but the rating, the photo as large as it can be. */
  mini?: boolean;
};

/**
 * A whole card on one canvas, still, to choose a piece from: the player's own, with what can be
 * read at that size, their photo, name, title and overall rating. Gives false like `paintCard`.
 */
export function paintSample(
  canvas: HTMLCanvasElement,
  art: CardArt,
  scale: number,
  face: SampleFace,
): boolean {
  ink.frame++;
  ink.missing = false;
  const c = ready(canvas, scale);
  const top = cardTop(art.layout);
  const place = face.mini ? MINI.photo : top.photo;
  under(c, art, scale, STILL_AT, false, face.title !== null && !face.mini, place);
  player(c, art, face, place);
  over(c, art, scale, STILL_AT, false, face.value, face.mini ? MINI.rating : top.rating);
  return !ink.missing;
}

const NAMES = 'BarlowCondensed_700Bold, sans-serif';

function player(
  c: Ctx,
  art: CardArt,
  { name, title, photo, mini }: SampleFace,
  place: CardTop['photo'],
) {
  const write = (text: string, y: number, size: number, width: number, colour: string, x = 0) => {
    c.font = `${size}px ${NAMES}`;
    c.fillStyle = colour;
    c.fillText(text.toUpperCase(), x, y, width);
  };
  const r = place.r - 3;
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (photo && photo.naturalWidth > 0) {
    c.save();
    c.beginPath();
    c.arc(place.x, place.y, r, 0, Math.PI * 2);
    c.clip();
    // Covering the circle, like on the card.
    const k = (2 * r) / Math.min(photo.naturalWidth, photo.naturalHeight);
    const [w, h] = [photo.naturalWidth * k, photo.naturalHeight * k];
    c.drawImage(photo, place.x - w / 2, place.y - h / 2, w, h);
    c.restore();
  } else write(name.slice(0, 1), place.y + 4, r, 2 * r, WHITE, place.x);
  if (!mini) write(name, 254, 42, 280, WHITE);
  if (title !== null && !mini)
    write(title, (BAND.top + BAND.bottom) / 2 + 1, 23, 170, cardInk(art).onBlock);
  c.restore();
}

/** The other side: the same outline, dark and quiet under the texts of the back. */
export function paintBack(canvas: HTMLCanvasElement, art: CardArt, scale: number) {
  const { frame: F, palette: p } = art;
  const c = ready(canvas, scale);
  const outline = shape(F.o, F.r ?? (F.post ? 16 : 9));
  const floor = c.createLinearGradient(0, -60, 0, 620);
  floor.addColorStop(0, ground(p[0], 0.2));
  floor.addColorStop(1, ground(p[1 % p.length], 0.07));
  c.lineJoin = 'round';
  c.save();
  c.shadowColor = 'rgba(2,4,14,.7)';
  c.shadowBlur = 14 * scale;
  c.shadowOffsetY = 6 * scale;
  c.fillStyle = floor;
  c.fill(outline);
  c.restore();
  const metal = art.mythic
    ? holoGradient(c, -190, -40, 190, 620, 0)
    : c.createLinearGradient(-190, -40, 190, 620);
  if (!art.mythic) {
    const m = art.metal;
    metal.addColorStop(0, mix(m[0], WHITE, 0.75));
    metal.addColorStop(0.3, m[0]);
    metal.addColorStop(0.7, m[1 % m.length]);
    metal.addColorStop(1, mix(m[0], WHITE, 0.6));
  }
  // A thin line inside, at the same distance all along however jagged the outline is.
  c.save();
  c.clip(outline);
  line(c, outline, 21, alpha(mix(p[0], WHITE, 0.4), 0.35));
  line(c, outline, 18.4, floor);
  c.restore();
  line(c, outline, 5, metal);
}
