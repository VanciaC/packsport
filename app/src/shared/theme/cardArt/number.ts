import { channels, memo, mix, NAVY, newCanvas, noise, WHITE } from './canvas';
import type { CardArt } from './pieces';
import type { Ctx } from './types';

/** The letters of the overall rating (#336): the ones of a scoreboard. Loaded by fonts.ts. */
export const FIGURES = 'Teko_700Bold, Impact, sans-serif';

/** The sheet a number is drawn on, in the card's units: its room, its thickness and its edge. */
const W = 220;
const H = 170;

/** Digits `high` units tall, the whole number within `room` units. */
type Size = { high: number; room: number };
type Stops = [number, string][];
type Write = (
  c: Ctx,
  how: 'fillText' | 'strokeText',
  /** Beside its place: for the thickness and the bevel. */
  dx?: number,
  dy?: number,
) => void;

const gradient = (c: Ctx, stops: Stops, x0: number, y0: number, x1: number, y1: number) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
};

/** A sheet of `k` pixels per unit, its origin in its middle. */
function sheet(k: number): Ctx {
  const c = newCanvas(Math.ceil(W * k), Math.ceil(H * k)).getContext('2d')!;
  c.setTransform(k, 0, 0, k, (W * k) / 2, (H * k) / 2);
  c.lineJoin = 'round';
  return c;
}

const lay = (c: Ctx, from: HTMLCanvasElement) => c.drawImage(from, -W / 2, -H / 2, W, H);

/** How thick each number is, and how wide its dark edge, for digits 66 tall. */
const BUILD: Record<string, { depth: number; edge: number }> = {
  CLASSIC: { depth: 2.5, edge: 6 },
  TWO_TONE: { depth: 6, edge: 6.5 },
  FLOCKED: { depth: 3, edge: 10 },
  RELIEF: { depth: 6, edge: 6.5 },
  METAL: { depth: 6, edge: 6.5 },
};

/** The front of the digits and what is behind it, apart: the light only runs over the front. */
function draw(value: string, art: CardArt, { high, room }: Size, k: number, unit: number) {
  const look = Object.hasOwn(BUILD, art.ratingNumber) ? art.ratingNumber : 'CLASSIC';
  const main = art.palette[0];
  const deep = art.palette[1 % art.palette.length];
  const metal = art.metal[0];
  const flocked = look === 'FLOCKED';
  const forged = look === 'METAL';
  const z = high / 66;
  const y = high / 2;
  const depth = BUILD[look].depth * z;
  const back = sheet(k);
  const face = sheet(k);
  for (const c of [back, face]) c.font = `${unit * high}px ${FIGURES}`;

  // Letter by letter: a little apart, so each keeps its edge and its thickness.
  const letters = [...value].map((letter) => ({ letter, width: back.measureText(letter).width }));
  const gap = 1.5 * z;
  const width = letters.reduce((sum, each) => sum + each.width + gap, -gap);
  const fit = Math.min(1.15, (room - depth * 0.42) / width);
  const half = (width * fit) / 2;
  const write: Write = (c, how, dx = 0, dy = 0) => {
    c.save();
    c.translate(dx - depth * 0.21, dy - depth / 2);
    c.scale(fit, 1);
    let x = -width / 2;
    for (const { letter, width: own } of letters) {
      c[how](letter, x, y);
      x += own + gap;
    }
    c.restore();
  };

  // Behind: a dark edge, so it stands out of any background, then its thickness.
  const side = forged ? mix(metal, NAVY, 0.58) : mix(deep, NAVY, 0.3);
  back.strokeStyle = '#060918';
  back.lineWidth = BUILD[look].edge * z;
  write(back, 'strokeText');
  write(back, 'strokeText', depth * 0.42, depth);
  back.lineWidth = (flocked ? 6 : 1.5) * z;
  for (let i = depth; i > 0; i -= 0.5) {
    back.fillStyle = back.strokeStyle = mix(side, NAVY, (0.5 * i) / depth);
    write(back, 'strokeText', i * 0.42, i);
    write(back, 'fillText', i * 0.42, i);
  }
  if (flocked) {
    // White around the cloth, or dark around a white one.
    const pale = Math.min(...channels(main)) > 200;
    back.strokeStyle = pale ? mix(deep, NAVY, 0.55) : WHITE;
    back.lineWidth = 6 * z;
    write(back, 'strokeText');
  }

  // No light ever stops at mid-height: it would cut the digits in two.
  if (forged) {
    // Like the frame: the light goes through it aslant, several times.
    face.fillStyle = gradient(
      face,
      [
        [0, mix(metal, WHITE, 0.92)],
        [0.2, mix(metal, WHITE, 0.45)],
        [0.36, metal],
        [0.48, mix(metal, NAVY, 0.2)],
        [0.58, mix(metal, WHITE, 0.3)],
        [0.66, mix(metal, WHITE, 0.95)],
        [0.76, mix(metal, WHITE, 0.2)],
        [1, mix(metal, NAVY, 0.22)],
      ],
      -half,
      -y * 1.1,
      half * 0.9,
      y * 1.1,
    );
  } else if (flocked) {
    const cloth: Stops = [
      [0, mix(main, WHITE, 0.14)],
      [1, mix(deep, main, 0.4)],
    ];
    face.fillStyle = gradient(face, cloth, 0, -y, 0, y);
  } else if (look === 'TWO_TONE') face.fillStyle = WHITE;
  else {
    const light: Stops = [
      [0, WHITE],
      [0.35, mix(main, WHITE, 0.9)],
      [1, mix(main, WHITE, look === 'RELIEF' ? 0.3 : 0.5)],
    ];
    face.fillStyle = gradient(face, light, -half * 0.3, -y, half * 0.3, y);
  }
  write(face, 'fillText');

  // From here on, only over the digits.
  face.globalCompositeOperation = 'source-atop';
  if (look === 'TWO_TONE') {
    const colour: Stops = [
      [0, main],
      [1, mix(main, deep, 0.55)],
    ];
    face.fillStyle = gradient(face, colour, 0, -y, 0, y);
    face.beginPath();
    face.moveTo(-half - 4, y + 4);
    face.lineTo(half + 4, -y - 4);
    face.lineTo(half + 4, y + 9);
    face.lineTo(-half - 4, y + 9);
    face.fill();
  }
  const threads = (count: number, thread: (i: number) => [number, number, number, number]) => {
    for (let i = 0; i < count; i++) {
      const [x0, y0, x1, y1] = thread(i);
      face.beginPath();
      face.moveTo(x0, y0);
      face.lineTo(x1, y1);
      face.stroke();
    }
  };
  if (flocked) {
    face.strokeStyle = 'rgba(255,255,255,.15)';
    face.lineWidth = 0.8;
    threads(74, (i) => [-110 + 3 * i, -60, -80 + 3 * i, 60]);
  }
  if (forged) {
    // Brushed, along the light.
    face.lineWidth = 0.35;
    threads(95, (i) => {
      const n = noise(i * 3.1);
      const at = -y - 6 + ((high + 8) * i) / 95;
      face.strokeStyle =
        n > 0.5 ? `rgba(255,255,255,${0.13 * n})` : `rgba(5,8,24,${0.12 * (1 - n)})`;
      return [-half - 6, at + 2, half + 6, at - 2];
    });
  }
  if (forged || look === 'RELIEF') {
    // A bevel: light on the edges that face it, shade on the others. An edge is the number less the
    // same number moved aside, not a line around it: the letters' outlines cross themselves.
    const bevel = (colour: string, by: number, strength: number) => {
      const rim = sheet(k);
      rim.font = face.font;
      rim.fillStyle = colour;
      write(rim, 'fillText');
      rim.globalCompositeOperation = 'destination-out';
      write(rim, 'fillText', by, by * 1.15);
      face.globalAlpha = strength;
      lay(face, rim.canvas);
      face.globalAlpha = 1;
    };
    const by = (forged ? 2 : 1.8) * z;
    const shade = forged ? mix(metal, NAVY, 0.6) : mix(deep, main, 0.3);
    bevel(shade, -by, forged ? 0.75 : 0.7);
    bevel(WHITE, by, 0.95);
  }
  return { back: back.canvas, face: face.canvas, strong: forged };
}

/**
 * The overall rating itself, its middle at the origin: in front of the card, with a thickness and a
 * shadow. `pixels`: how many the canvas has per unit, to be sharp without being drawn too large.
 */
export function writeNumber(
  c: Ctx,
  value: string,
  art: CardArt,
  size: Size,
  { t, live, pixels }: { t: number; live: boolean; pixels: number },
) {
  if (!/\d/.test(value)) {
    // No rating yet: a plain dash.
    c.fillStyle = WHITE;
    c.beginPath();
    c.roundRect(-18, -4, 36, 8, 4);
    c.fill();
    return;
  }
  // By steps, so a size that changes a little keeps the same drawing.
  const k = Math.max(0.5, Math.ceil(pixels * 2.4) / 2);
  c.save();
  // The font size for digits one unit tall, whatever the font: it may not be loaded yet.
  c.font = `100px ${FIGURES}`;
  c.textBaseline = 'alphabetic';
  const unit = 100 / (c.measureText('8').actualBoundingBoxAscent || 72);
  const make = () => draw(value, art, size, k, unit);
  // A moving card paints it many times a second: only the light on it changes.
  const { high, room } = size;
  const key = [value, art.ratingNumber, art.palette, art.metal[0], high, room, k, unit];
  const { back, face, strong } = live ? memo(`number ${key}`, make) : make();
  c.shadowColor = 'rgba(2,4,14,.75)';
  c.shadowBlur = 11 * pixels;
  c.shadowOffsetX = 3 * pixels;
  c.shadowOffsetY = 8 * pixels;
  lay(c, back);
  c.shadowColor = 'transparent';
  if (!live) lay(c, face);
  else {
    const lit = memo(`lit ${k}`, () => sheet(k));
    lit.globalCompositeOperation = 'copy';
    lay(lit, face);
    lit.globalCompositeOperation = 'source-atop';
    const x = -190 + ((t * 0.3) % 1) * 560;
    const sweep: Stops = [
      [0, 'rgba(255,255,255,0)'],
      [0.5, `rgba(255,255,255,${strong ? 0.9 : 0.65})`],
      [1, 'rgba(255,255,255,0)'],
    ];
    lit.fillStyle = gradient(lit, sweep, x, 0, x + 26, 14);
    lit.fillRect(-W / 2, -H / 2, W, H);
    lay(c, lit.canvas);
  }
  c.restore();
}
