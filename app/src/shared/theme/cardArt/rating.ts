import {
  alpha,
  dot,
  HOLO,
  holoGradient,
  line,
  mix,
  NAVY,
  NUMBERS,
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

/** The widest a number may be before it is drawn smaller: "10.0". */
const WIDEST = 122;

/** The number, large, slanted and in relief: it sticks out of its plate. */
function bigNumber(c: Ctx, value: string, top: string, low: string, edge: string, depth: string) {
  if (!/\d/.test(value)) {
    // No rating yet: a plain dash. In relief, the sign would be a block.
    const dash = new Path2D();
    dash.roundRect(-22, -6, 44, 12, 4);
    line(c, dash, 6, edge);
    c.fillStyle = top;
    c.fill(dash);
    return;
  }
  const [whole, ...rest] = value.split(/(?=[.,])/);
  const decimals = rest.join('');
  c.save();
  c.transform(1, 0, -0.13, 1, 2, 0);
  c.textAlign = 'left';
  c.lineJoin = 'round';
  const large = `92px ${NUMBERS}`;
  const small = `60px ${NUMBERS}`;
  c.font = large;
  const w1 = c.measureText(whole).width;
  c.font = small;
  const w2 = c.measureText(decimals).width;
  const fit = Math.min(1, WIDEST / (w1 + w2));
  c.scale(fit, fit);
  const x = -(w1 + w2) / 2 + 1;
  const y = 32;
  const each = (dx: number, dy: number, draw: (s: string, x: number, y: number) => void) => {
    c.font = large;
    draw(whole, x + dx, y + dy);
    c.font = small;
    draw(decimals, x + w1 - 1 + dx, y + dy);
  };
  const stroke = (s: string, sx: number, sy: number) => c.strokeText(s, sx, sy);
  const fill = (s: string, sx: number, sy: number) => c.fillText(s, sx, sy);
  c.lineWidth = 11;
  c.strokeStyle = edge;
  each(0, 0, stroke);
  each(4, 5, stroke);
  c.fillStyle = depth;
  for (let i = 5; i > 0; i--) each(i * 0.8, i, fill);
  const g = c.createLinearGradient(0, y - 66, 0, y);
  g.addColorStop(0, top);
  g.addColorStop(0.5, top);
  g.addColorStop(0.52, low);
  g.addColorStop(1, mix(low, top, 0.35));
  c.fillStyle = g;
  each(0, 0, fill);
  c.restore();
}

const stops = (g: CanvasGradient, list: [number, string][]) => {
  list.forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
};

/** The overall rating, above everything else: a plate in the card's colours and its number. */
export function rating(c: Ctx, art: CardArt, value: string, t: number, lv: boolean) {
  const p = art.palette;
  const style =
    art.ratingStyle === 'CLASSIC' ? (art.mythic ? 'FEAT_NIGHT' : 'PLAIN') : art.ratingStyle;
  const rare = style === 'HOLOGRAPHIC' || style === 'FEAT_NIGHT';
  const q = path(SHAPES[art.ratingShape] ?? SHAPES.CLASSIC);
  const effects = rare ? art.ratingFx && MYTHIC_EFFECTS[art.ratingFx] : RATING_EFFECTS[art.fx];
  const time = lv ? t : 1.4;
  const size = (lv ? 1 + 0.02 * Math.sin(t * 2.4) : 1) * (rare ? 1.06 : 1);
  const beside = (side: 0 | 1) => {
    if (!lv || !effects) return;
    c.save();
    effects[side]?.(c, t, p);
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
  } else if (lv) dot(c, 0, 0, 104, p[0], art.fx === 'none' ? 0.35 : 0.75);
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
  } else if (style === 'NIGHT')
    line(
      c,
      q,
      5,
      stops(c.createLinearGradient(-57, -45, 57, 45), [
        [0, mix(p[0], WHITE, 0.7)],
        [0.5, p[0]],
        [1, mix(p[p.length - 1], WHITE, 0.3)],
      ]),
    );
  else line(c, q, 3.5, art.frame.calm && style === 'PLAIN' ? '#6B4820' : WHITE);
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

  const deep = p[1 % p.length];
  const edge = mix(deep, '#060918', 0.78);
  if (style === 'FEAT_NIGHT') bigNumber(c, value, WHITE, '#CDBBFF', '#0B0B2E', '#7A4DFF');
  else if (style === 'HOLOGRAPHIC') bigNumber(c, value, WHITE, '#E4DCFF', '#1B1559', '#5B3BD6');
  else if (style === 'PLAIN')
    bigNumber(c, value, WHITE, mix(p[0], WHITE, 0.5), edge, mix(deep, '#060918', 0.35));
  else
    bigNumber(
      c,
      value,
      mix(p[0], WHITE, 0.85),
      mix(p[0], WHITE, 0.3),
      edge,
      mix(deep, '#060918', 0.4),
    );
  c.restore();
}
