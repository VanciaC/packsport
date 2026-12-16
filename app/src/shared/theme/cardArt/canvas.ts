import type { Ctx, EdgePoint, FrameArt, Palette, Point } from './types';

/** The fonts of the app (see fonts.ts), with what stands in for them until they are loaded. */
export const DISPLAY = 'BarlowCondensed_800ExtraBold, Impact, sans-serif';

export const steps = (n: number) => [...Array(n).keys()];

export const TAU = Math.PI * 2;

/**
 * The world of a card, in its own units: the card is about 364 wide around x = 0, its top edge at
 * y = 0 and its foot near y = 590. The rest is the room its aura fades in.
 */
export const WORLD_W = 680;
export const WORLD_H = 960;
export const ORIGIN_X = 340;
export const ORIGIN_Y = 220;

/**
 * What the drawing of one card sets for all that is drawn in it: one card is painted at a time.
 * `tint` colours a background, `dyed` says the player chose a colour of their own, and `frame`
 * counts the paintings, so a matter asked for twice in one is computed once. `missing` says a matter
 * was not ready yet (#338): a still card has to be painted again.
 */
export const ink: { tint: Palette | null; dyed: boolean; frame: number; missing: boolean } = {
  tint: null,
  dyed: false,
  frame: 0,
  missing: false,
};

export const newCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

export const noise = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const channels = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const TINTS: Record<string, string> = {};

/** A colour in the card's tint: light ones stay light, whites almost white. */
export function tinted(h: string) {
  if (!ink.tint) return h;
  const key = ink.tint.join() + h;
  if (TINTS[key]) return TINTS[key];
  const q = channels(h),
    l = (q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11) / 255,
    b = channels(ink.tint[Math.abs((q[0] * 7 + q[1] * 13 + q[2] * 29) | 0) % ink.tint.length]),
    k = l > 0.92 ? 0.7 : Math.max(0, (l - 0.7) * 1.2);
  return (TINTS[key] =
    '#' +
    b
      .map((x) =>
        Math.round(x + (255 - x) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join(''));
}

export const alpha = (h: string, a: number) => `rgba(${channels(h)},${a})`;

export const tintedAlpha = (h: string, a: number) => alpha(tinted(h), a);

export const mix = (a: string, b: string, k: number) => {
  const p = channels(a),
    q = channels(b);
  return (
    '#' +
    p
      .map((x, i) =>
        Math.round(x + (q[i] - x) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};

export const NAVY = '#0B1230';

export const WHITE = '#FFFFFF';

export const HOLO = ['#8FF3FF', '#B9A2FF', '#FF9AD5', '#FFE38A', '#9CFFC6', '#8FF3FF'];

export const path = (d: string) => new Path2D(d);

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const GLOWS: Record<string, HTMLCanvasElement> = {};

export function dot(c: Ctx, x: number, y: number, r: number, col: string, a = 1) {
  col = tinted(col);
  let g = GLOWS[col];
  if (!g) {
    g = GLOWS[col] = newCanvas(64, 64);
    const k = g.getContext('2d')!,
      q = k.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, '#fff');
    q.addColorStop(0.18, col);
    q.addColorStop(0.5, alpha(col, 0.25));
    q.addColorStop(1, alpha(col, 0));
    k.fillStyle = q;
    k.fillRect(0, 0, 64, 64);
  }
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= Math.max(0, Math.min(1, a));
  c.drawImage(g, x - r, y - r, r * 2, r * 2);
  c.restore();
}

export function embers(
  c: Ctx,
  t: number,
  n: number,
  cols: string[],
  { w = 190, y0 = 600, rise = 640, r = 6 } = {},
) {
  for (let i = 0; i < n; i++) {
    const sp = 0.12 + noise(i) * 0.2,
      l = (t * sp + noise(i + 50)) % 1,
      x = (i % 2 ? 1 : -1) * (w * (0.55 + 0.5 * noise(i + 9))) + Math.sin(t * 1.4 + i * 2) * 14 * l,
      y = y0 - l * rise - noise(i + 3) * 60;
    dot(
      c,
      x,
      y,
      r * (0.4 + noise(i + 7)),
      cols[i % cols.length],
      Math.sin(l * Math.PI) * (0.6 + 0.4 * Math.sin(t * 9 + i)),
    );
  }
}

export function beam(
  c: Ctx,
  x: number,
  y: number,
  ang: number,
  len: number,
  wid: number,
  col: string,
  a: number,
) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.globalCompositeOperation = 'lighter';
  const g = c.createLinearGradient(0, 0, 0, len);
  g.addColorStop(0, tintedAlpha(col, a));
  g.addColorStop(0.5, tintedAlpha(col, a * 0.35));
  g.addColorStop(1, tintedAlpha(col, 0));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-5, 0);
  c.lineTo(5, 0);
  c.lineTo(wid, len);
  c.lineTo(-wid, len);
  c.fill();
  c.restore();
}

export const line = (c: Ctx, d: string | Path2D, w: number, col: string | CanvasGradient) => {
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke(typeof d === 'string' ? path(d) : d);
};

export const sides = (c: Ctx, f: (c: Ctx, side: number) => void) =>
  [1, -1].forEach((s) => {
    c.save();
    c.scale(s, 1);
    f(c, s);
    c.restore();
  });

export const hexa = (x: number, y: number, r: number) =>
  'M' +
  steps(6)
    .map(
      (i) =>
        `${(x + r * Math.sin((i * TAU) / 6)).toFixed(1)} ${(y - r * Math.cos((i * TAU) / 6)).toFixed(1)}`,
    )
    .join('L') +
  'Z';

/** The centres of a honeycomb over the whole card. */
export const HIVE: [number, number][] = steps(20).flatMap((row) =>
  steps(13).map((i): [number, number] => [(i - 6) * 43 + (row % 2 ? 21.5 : 0), (row - 2) * 37]),
);

/** A curve: `[x, y]` is a point, `[cx, cy, x, y]` a rounded step to `x, y`. */
export const curve = (a: Point[]) => {
  const o: Point[] = [];
  a.forEach((q) => {
    if (q.length === 2) {
      o.push(q);
      return;
    }
    const [x0, y0] = o[o.length - 1],
      [cx, cy, x, y] = q;
    for (let i = 1; i <= 9; i++) {
      const k = i / 9,
        j = 1 - k;
      o.push([j * j * x0 + 2 * j * k * cx + k * k * x, j * j * y0 + 2 * j * k * cy + k * k * y]);
    }
  });
  return o;
};

/** A closed outline from its right half, mirrored, with softened corners. */
const mirrored = (h: Point[]) =>
  [
    ...h,
    ...h
      .slice(0, -1)
      .reverse()
      .filter((p) => p[0] > 0)
      .map((p) => [-p[0], p[1]]),
  ].filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);

export function shape(h: Point[], r = 10, k = 1, ky = k, cy = 290) {
  const a = mirrored(h).map(([x, y]) => [x * k, cy + (y - cy) * ky]),
    n = a.length,
    p = new Path2D(),
    m = [(a[0][0] + a[n - 1][0]) / 2, (a[0][1] + a[n - 1][1]) / 2];
  if (!r) {
    a.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
    p.closePath();
    return p;
  }
  p.moveTo(m[0], m[1]);
  for (let i = 0; i < n; i++) {
    const q = a[i],
      z = a[(i + 1) % n],
      e = a[(i - 1 + n) % n];
    const R = Math.min(
      r,
      Math.hypot(z[0] - q[0], z[1] - q[1]) / 2,
      Math.hypot(e[0] - q[0], e[1] - q[1]) / 2,
    );
    p.arcTo(q[0], q[1], (q[0] + z[0]) / 2, (q[1] + z[1]) / 2, R);
  }
  p.closePath();
  return p;
}

export const perimeter = (h: Point[]) => {
  const a = mirrored(h);
  return a.reduce((s, p, i) => {
    const q = a[(i + 1) % a.length];
    return s + Math.hypot(p[0] - q[0], p[1] - q[1]);
  }, 0);
};

const EDGES = new WeakMap<FrameArt, EdgePoint[]>();

/** 160 points along the outline, with the direction out of the card. */
export function edge(F: FrameArt) {
  const done = EDGES.get(F);
  if (done) return done;
  const a = mirrored(F.o),
    n = a.length,
    o: EdgePoint[] = [];
  let L = 0;
  const g = a.map((p, i) => {
    const q = a[(i + 1) % n],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    L += l;
    return l;
  });
  const M = 160;
  let i = 0,
    acc = 0;
  for (let k = 0; k < M; k++) {
    const d = (k * L) / M;
    while (i < n - 1 && acc + g[i] < d) {
      acc += g[i];
      i++;
    }
    const p = a[i],
      q = a[(i + 1) % n],
      u = (d - acc) / (g[i] || 1),
      x = lerp(p[0], q[0], u),
      y = lerp(p[1], q[1], u),
      h = Math.hypot(x / 190, (y - 290) / 300) || 1;
    const nx = x / 190 / h,
      ny = (y - 290) / 300 / h,
      m = Math.hypot(nx, ny) || 1;
    o.push([x, y, nx / m, ny / m]);
  }
  EDGES.set(F, o);
  return o;
}

export const edgeAt = (e: EdgePoint[], i: number): EdgePoint => {
  const n = e.length;
  i = ((i % n) + n) % n;
  const a = i | 0,
    p = e[a],
    q = e[(a + 1) % n],
    u = i - a;
  return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u), lerp(p[3], q[3], u)];
};

export function spark(c: Ctx, x: number, y: number, r: number, col: string, a: number) {
  if (a <= 0.02) return;
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= Math.min(1, a);
  dot(c, 0, 0, r * 0.9, col, 0.8);
  c.fillStyle = '#fff';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const g = (i * TAU) / 8,
      q = i % 2 ? r * 0.09 : r;
    c.lineTo(Math.sin(g) * q, -Math.cos(g) * q);
  }
  c.fill();
  c.restore();
}

export const twinkles = (
  c: Ctx,
  F: FrameArt,
  t: number,
  n: number,
  col: string,
  r: number,
  v = 1.6,
) => {
  const e = edge(F);
  steps(n).forEach((i) => {
    const T = t * v * (0.6 + noise(i) * 0.6) + i * 1.7,
      j = Math.floor(T / TAU),
      p = e[(noise(i * 7 + j * 3.3) * e.length) | 0],
      o = noise(i + j) * 16;
    spark(
      c,
      p[0] + p[2] * o,
      p[1] + p[3] * o,
      r * (0.5 + noise(i + j * 2) * 0.7),
      col,
      Math.pow(Math.max(0, Math.sin((T % TAU) / 2)), 5),
    );
  });
};

const SPOTS = [
  [170, 18],
  [-150, 250],
  [176, 330],
  [-176, 40],
  [60, -6],
  [176, 160],
  [-176, 420],
  [-70, -6],
];

/**
 * A shot every 3.6 s, never twice in a row at the same spot: the frame, the aura and the
 * background read the same one.
 */
export const shot = (t: number) => {
  const n = Math.floor(t / 3.6),
    [x, y] = SPOTS[(n * 3) % SPOTS.length];
  return { T: t % 3.6, x, y, n };
};

export const holoGradient = (c: Ctx, x0: number, y0: number, x1: number, y1: number, t: number) => {
  const g = c.createLinearGradient(x0, y0, x1, y1),
    k = (((t * 0.12) % 1) + 1) % 1;
  for (let i = 0; i <= 10; i++) {
    const u = ((i / 10 + k) % 1) * 5,
      j = Math.floor(u);
    g.addColorStop(i / 10, mix(HOLO[j], HOLO[(j + 1) % 5], u - j));
  }
  return g;
};

const cache = new Map<string, unknown>();

/** Drawn once, then reused: the oldest one goes when there are too many to keep in memory. */
export function memo<T>(key: string, draw: () => T): T {
  if (!cache.has(key)) {
    if (cache.size >= 40) cache.delete(cache.keys().next().value!);
    cache.set(key, draw());
  }
  return cache.get(key) as T;
}
