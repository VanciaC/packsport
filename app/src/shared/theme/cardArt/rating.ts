import {
  alpha,
  DISPLAY,
  dot,
  HOLO,
  holoGradient,
  line,
  mix,
  NAVY,
  noise,
  path,
  spark,
  steps,
  TAU,
  WHITE,
} from './canvas';
import type { CardArt } from './pieces';
import type { Ctx, Drawer, EffectName, Palette } from './types';

const around = (
  c: Ctx,
  t: number,
  p: Palette,
  n: number,
  front: boolean,
  rx: number,
  ry: number,
  v: number,
  f: (x: number, y: number, i: number, z: number) => void,
) =>
  steps(n).forEach((i) => {
    const a = (i * TAU) / n + t * v,
      z = Math.sin(a);
    if (z > 0 !== front) return;
    const x = Math.cos(a) * rx,
      y = z * ry;
    f(x * 0.96 + y * 0.28, y * 0.96 - x * 0.28, i, z);
  });

const puff = (c: Ctx, t: number, p: Palette, front: boolean) =>
  around(c, t, p, 18, front, 72, 44, 0.9, (x: number, y: number, i: number) =>
    dot(c, x, y + 6 * Math.sin(t + i), 26, p[i % p.length], front ? 0.35 : 0.75),
  );

/** Three auras alone have a discreet effect on the rating; with the others it just glows. */
const RATING_EFFECTS: Partial<Record<EffectName, (Drawer | null)[]>> = {
  galaxy: [
    (c, t, p) => {
      puff(c, t * 0.5, p, false);
      around(c, t, p, 26, false, 82, 30, 1.3, (x: number, y: number, i: number) =>
        dot(c, x, y, i % 6 ? 7 : 15, i % 2 ? '#FFFFFF' : p[i % p.length], 1),
      );
    },
    (c, t, p) =>
      around(c, t, p, 26, true, 82, 30, 1.3, (x: number, y: number, i: number) =>
        dot(
          c,
          x,
          y,
          i % 6 ? 7 : 17,
          i % 2 ? '#FFFFFF' : p[i % p.length],
          Math.abs(x) > 50 || i % 6 === 0 ? 1 : 0.25,
        ),
      ),
  ],
  stars: [
    (c, t, p) => {
      puff(c, t * 0.4, p, false);
      steps(16).forEach((i) => {
        const a = (i * TAU) / 16;
        spark(
          c,
          Math.cos(a) * (64 + noise(i) * 18),
          Math.sin(a) * (54 + noise(i + 2) * 18),
          13,
          p[0],
          Math.abs(Math.sin(t * 1.7 + i * 2)),
        );
      });
    },
  ],
  genie: [
    (c, t, p) => puff(c, t, p, false),
    (c, t, p) => {
      puff(c, t, p, true);
      steps(6).forEach((i) =>
        spark(
          c,
          Math.cos(i * 1.05 + t * 0.5) * 66,
          Math.sin(i * 1.05 + t * 0.5) * 54,
          13,
          p[p.length - 1],
          Math.abs(Math.sin(t * 2 + i * 2)),
        ),
      );
    },
  ],
};

/** The plates behind the number, around its centre. */
const SHAPES: Record<string, string> = {
  CLASSIC: 'M-45 -45H57L45 45H-57Z',
  SHIELD:
    'M0 -56C14 -46 34 -46 52 -51V4C52 34 26 50 0 62C-26 50 -52 34 -52 4V-51C-34 -46 -14 -46 0 -56Z',
  HEXAGON: 'M-34 -50H34L62 0L34 50H-34L-62 0Z',
  MEDAL: 'M0 -57A57 57 0 1 1 -.1 -57Z',
  NONE: 'M0 0Z',
};

const MYTHIC_EFFECTS: Partial<Record<EffectName, (Drawer | null)[]>> = {
  galaxy: RATING_EFFECTS.galaxy,
  genie: RATING_EFFECTS.genie,
  laurel: [
    (c, t, p) =>
      [1, -1].forEach((s) =>
        steps(8).forEach((i) => {
          const a = Math.PI / 2 - s * (0.3 + i * 0.27),
            x = Math.cos(a) * 76,
            y = Math.sin(a) * 64,
            sh = Math.pow(0.5 + 0.5 * Math.sin(t * 1.3 - i * 0.6), 5);
          c.save();
          c.translate(x, y);
          c.rotate(a - s * 1.15);
          c.fillStyle = mix(mix(p[1], p[0], 0.55), WHITE, 0.15 + sh * 0.6);
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(9, -8, 21, 0);
          c.quadraticCurveTo(9, 6, 0, 0);
          c.fill();
          c.restore();
        }),
      ),
    null,
  ],
  caustic: [
    null,
    (c, t, p) =>
      steps(5).forEach((i) => {
        const a = (i * TAU) / 5 + 0.5;
        spark(
          c,
          Math.cos(a) * 62,
          Math.sin(a) * 50,
          24,
          mix(p[0], WHITE, 0.5),
          Math.pow(Math.max(0, Math.sin(t * 1.5 + i * 1.9)), 4),
        );
      }),
  ],
};

/** The room for the number on each plate, inside its rim: it never sticks out (#325). */
const ROOM: Record<string, number> = { CLASSIC: 80, SHIELD: 76, HEXAGON: 78, MEDAL: 76, NONE: 104 };

/** The number, in the letters of the card: straight, with a thin dark edge to stand off the plate. */
function writeNumber(
  c: Ctx,
  value: string,
  room: number,
  { top, low, edge }: { top: string; low: string; edge: string | null },
) {
  c.save();
  if (!/\d/.test(value)) {
    // No rating yet: a plain dash.
    c.fillStyle = top;
    c.beginPath();
    c.roundRect(-18, -4, 36, 8, 4);
    c.fill();
    c.restore();
    return;
  }
  c.font = `68px ${DISPLAY}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.lineJoin = 'round';
  const { width, actualBoundingBoxAscent: height } = c.measureText(value);
  const fit = Math.min(1, room / width);
  c.scale(fit, fit);
  // In the middle by the height of the digits, not of the line.
  const y = height / 2;
  if (edge) {
    c.lineWidth = 7;
    c.strokeStyle = edge;
    c.strokeText(value, 0, y);
  }
  const g = c.createLinearGradient(0, -y, 0, y);
  g.addColorStop(0, top);
  g.addColorStop(1, low);
  c.fillStyle = g;
  c.fillText(value, 0, y);
  c.restore();
}

const stops = (g: CanvasGradient, list: [number, string][]) => {
  list.forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
};

/**
 * The overall rating, above everything else. Its plate is forged like the crest (#325): the metal of
 * the frame around a night in the card's colours, so it belongs to the card it stands on. `zoom`:
 * larger on a card of a list, where it would be too small to read (#331).
 */
export function rating(c: Ctx, art: CardArt, value: string, t: number, lv: boolean, zoom = 1) {
  const p = art.palette;
  const style =
    art.ratingStyle === 'CLASSIC' ? (art.mythic ? 'FEAT_NIGHT' : 'NIGHT') : art.ratingStyle;
  const rare = style === 'HOLOGRAPHIC' || style === 'FEAT_NIGHT';
  const q = path(SHAPES[art.ratingShape] ?? SHAPES.CLASSIC);
  const effects = rare ? art.ratingFx && MYTHIC_EFFECTS[art.ratingFx] : RATING_EFFECTS[art.fx];
  const time = lv ? t : 1.4;
  const size = (lv ? 1 + 0.02 * Math.sin(t * 2.4) : 1) * (rare ? 1.06 : 1) * zoom;
  const beside = (side: 0 | 1) => {
    if (!lv || !effects) return;
    c.save();
    effects[side]?.(c, t, art.glow);
    c.restore();
  };
  c.save();
  c.translate(-124, 96);
  c.scale(size, size);
  c.lineJoin = 'round';
  if (rare) {
    // A soft iridescent halo, turning slowly.
    steps(10).forEach((i) => {
      const a = (i * TAU) / 10 + time * 0.35;
      dot(c, Math.cos(a) * 50, Math.sin(a) * 40, 48, HOLO[i % 5], lv ? 0.3 : 0.15);
    });
  } else if (lv && !art.frame.plain) dot(c, 0, 0, 84, p[0], art.fx === 'none' ? 0.2 : 0.45);
  beside(0);

  c.save();
  c.shadowColor = 'rgba(2,4,14,.85)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 5;
  const body = c.createLinearGradient(-55, -45, 50, 45);
  if (style === 'HOLOGRAPHIC') c.fillStyle = holoGradient(c, -62, -40, 62, 40, time * 0.9);
  else if (style === 'PLAIN')
    c.fillStyle = stops(body, [
      [0, mix(p[0], WHITE, 0.45)],
      [0.45, p[0]],
      [1, mix(p[1 % p.length], p[0], 0.25)],
    ]);
  else if (style === 'GLASS')
    c.fillStyle = stops(body, [
      [0, 'rgba(255,255,255,.42)'],
      [0.5, alpha(mix(NAVY, p[0], 0.3), 0.62)],
      [1, alpha(NAVY, 0.72)],
    ]);
  else
    c.fillStyle = stops(body, [
      [0, mix(NAVY, style === 'NIGHT' ? p[0] : '#7A4DFF', 0.34)],
      [1, '#090E28'],
    ]);
  c.fill(q);
  c.restore();

  c.save();
  c.clip(q);
  const facet = (colour: string, d: string) => {
    c.fillStyle = colour;
    c.fill(path(d));
  };
  if (style === 'FEAT_NIGHT') {
    facet('#4A2FB8', 'M-70 -70H70V70H-70Z');
    facet('#2C1F86', 'M-70 70L70 -34V70Z');
    facet('#17124E', 'M-70 70L70 14V70Z');
    facet('rgba(255,255,255,.1)', 'M-70 -70H30L-70 24Z');
  }
  if (style === 'PLAIN') {
    facet('rgba(255,255,255,.22)', 'M-70 -70H36L-70 30Z');
    facet('rgba(5,8,24,.14)', 'M70 -10V70H-24Z');
  }
  if (style === 'HOLOGRAPHIC')
    facet('rgba(255,255,255,.26)', 'M-70 10L10 -70H50L-70 50ZM-20 70L70 -20V0L0 70Z');
  if (style === 'GLASS') facet('rgba(255,255,255,.14)', 'M-70 -70H70L-70 20Z');
  if (lv && !art.frame.calm) {
    const x = -150 + ((t * (rare ? 0.28 : 0.45)) % 1) * 420;
    const shine = style === 'PLAIN' || style === 'HOLOGRAPHIC' ? 0.85 : 0.4;
    c.fillStyle = stops(c.createLinearGradient(x, 0, x + 50, 14), [
      [0, 'rgba(255,255,255,0)'],
      [0.5, `rgba(255,255,255,${shine})`],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.fillRect(-70, -70, 140, 140);
  }
  c.restore();

  if (style === 'FEAT_NIGHT') {
    line(c, q, 8, holoGradient(c, -57, -45, 57, 45, time));
    line(c, q, 1.5, 'rgba(255,255,255,.9)');
  } else {
    // The same build as the crest: a rim of the frame's metal, then a thin dark gap.
    const m = art.metal;
    c.save();
    c.clip(q);
    if (!art.frame.plain) line(c, q, 15, mix(m[1 % m.length], NAVY, 0.62));
    line(
      c,
      q,
      art.frame.plain ? 5 : 10,
      art.frame.plain
        ? m[0]
        : stops(c.createLinearGradient(-57, -50, 57, 50), [
            [0, mix(m[0], WHITE, 0.72)],
            [0.3, m[0]],
            [0.55, m[1 % m.length]],
            [0.72, mix(m[0], WHITE, 0.4)],
            [1, m[m.length - 1]],
          ]),
    );
    c.restore();
  }
  if (rare && lv) {
    // A glint goes round the edge.
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.setLineDash([34, 346]);
    c.lineDashOffset = -t * 110;
    line(c, q, 9, 'rgba(255,255,255,.35)');
    line(c, q, 3.5, WHITE);
    c.restore();
  }
  beside(1);

  const room = ROOM[art.ratingShape] ?? ROOM.CLASSIC;
  const bare = art.ratingShape === 'NONE';
  if (style === 'PLAIN' && !bare) writeNumber(c, value, room, { top: NAVY, low: NAVY, edge: null });
  else if (style === 'HOLOGRAPHIC' && !bare)
    writeNumber(c, value, room, { top: WHITE, low: '#E4DCFF', edge: '#1B1559' });
  else
    writeNumber(c, value, room, {
      top: WHITE,
      low: rare ? '#CDBBFF' : mix(p[0], WHITE, 0.45),
      edge: bare ? '#060918' : null,
    });
  c.restore();
}
