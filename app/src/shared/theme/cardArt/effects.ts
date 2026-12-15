import {
  hexa,
  line,
  path,
  steps,
  TAU,
  newCanvas,
  noise,
  alpha,
  mix,
  WHITE,
  dot,
  embers,
  beam,
  HIVE,
  shape,
  edge,
  edgeAt,
  spark,
  twinkles,
  shot,
  memo,
  ink,
} from './canvas';
import { smoke } from './shader';
import type { Ctx, EdgePoint, Effect, EffectName, FrameArt, Palette, Plate } from './types';

/** A ribbon of smoke winding around the card. */
function coil(c: Ctx, t: number, p: Palette, front: boolean) {
  steps(3).forEach((j) => {
    for (let k = 0; k < 74; k++) {
      const u = k / 74,
        g = u * 11 - t * 1.5 + (j * TAU) / 3,
        z = Math.cos(g);
      if (z > 0 !== front) continue;
      const r = (228 - 40 * Math.abs(u - 0.5)) * Math.min(1, 0.15 + (1 - u) * 0 + u * 3),
        x = Math.sin(g) * r,
        y = 652 - u * 760,
        ed = Math.min(1, Math.pow(Math.abs(x) / 200, 3));
      const a = (front ? ed * 0.55 : 0.6) * Math.sin(u * Math.PI) * 0.75;
      dot(c, x, y, 30 * (1 - u * 0.35), p[j % p.length], a);
      if (k % 9 === 0 && a > 0.12)
        spark(c, x, y, 10, p[p.length - 1], a * (0.5 + 0.5 * Math.sin(t * 6 + k)));
    }
  });
}

const lamp = (F: FrameArt) => (F.board ? [218, -84] : [238, -118]);

const blade = (
  c: Ctx,
  x: number,
  y: number,
  dx: number,
  dy: number,
  l: number,
  w: number,
  sw: number,
  root: string,
  tip: string,
) => {
  const X = x + dx * l + sw,
    Y = y + dy * l,
    mx = x + dx * l * 0.5 + sw * 0.25,
    my = y + dy * l * 0.6,
    nx = -dy * w,
    ny = dx * w;
  const g = c.createLinearGradient(x, y, X, Y);
  g.addColorStop(0, root);
  g.addColorStop(1, tip);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - nx, y - ny);
  c.quadraticCurveTo(mx - nx * 0.8, my - ny * 0.8, X, Y);
  c.quadraticCurveTo(mx + nx * 0.8, my + ny * 0.8, x + nx, y + ny);
  c.fill();
};

const ring = (c: Ctx, F: FrameArt, k: number, w: number, col: string) =>
  line(c, shape(F.o, F.r ?? 9, 1 + k, 1 + k * 0.62), w, col);

/** An iridescent outline: each stretch takes the next colour. */
const foilEdge = (c: Ctx, e: EdgePoint[], t: number, p: Palette, k: number) => {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'butt';
  for (const [w, a, d] of [
    [52, 0.07, 12],
    [26, 0.16, 8],
    [9, 0.5, 4],
  ])
    for (let i = 0; i < 80; i++) {
      const u = ((((i / 80) * p.length * 2 + t * 0.55) % p.length) + p.length) % p.length,
        j = u | 0,
        col = mix(p[j], p[(j + 1) % p.length], u - j),
        A = edgeAt(e, i * 2),
        B = edgeAt(e, i * 2 + 2.2),
        s = 0.55 + 0.45 * Math.sin(i * 0.31 - t * 1.7);
      c.lineWidth = w;
      c.strokeStyle = alpha(col, a * k * (0.45 + s));
      c.beginPath();
      c.moveTo(A[0] + A[2] * d, A[1] + A[3] * d);
      c.lineTo(B[0] + B[2] * d, B[1] + B[3] * d);
      c.stroke();
    }
  c.restore();
};

/** The feathers of light of L'Envol. */
export const plume = (col: string) =>
  memo('pl' + col, () => {
    const C = newCanvas(150, 60),
      c = C.getContext('2d')!;
    c.translate(8, 30);
    const top = (u: number) => -20 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.62)), 0.9),
      mid = (u: number) => -9 * Math.sin(u * 2.2),
      g = c.createLinearGradient(0, 0, 134, 0);
    g.addColorStop(0, alpha(col, 0.35));
    g.addColorStop(0.45, alpha(mix(col, WHITE, 0.45), 0.95));
    g.addColorStop(1, 'rgba(255,255,255,.95)');
    c.fillStyle = g;
    c.shadowColor = col;
    c.shadowBlur = 8;
    c.beginPath();
    for (let i = 0; i <= 30; i++) {
      const u = i / 30;
      c.lineTo(u * 134, mid(u) + top(u));
    }
    for (let i = 30; i >= 0; i--) {
      const u = i / 30;
      c.lineTo(u * 134, mid(u) - top(u) * 0.72);
    }
    c.fill();
    c.shadowBlur = 0;
    c.globalCompositeOperation = 'destination-out';
    c.lineWidth = 0.9;
    c.strokeStyle = 'rgba(0,0,0,.5)';
    for (let i = 2; i < 30; i++) {
      const u = i / 30;
      [1, -0.72].forEach((s) => {
        c.beginPath();
        c.moveTo(u * 134, mid(u));
        c.lineTo(u * 134 + 12, mid(u) + top(u) * s * 1.1);
        c.stroke();
      });
    }
    c.lineWidth = 2.4;
    [
      [0.34, 1],
      [0.6, -0.72],
    ].forEach(([u, s]) => {
      c.beginPath();
      c.moveTo(u * 134, mid(u) + top(u) * s * 0.3);
      c.lineTo(u * 134 + 13, mid(u) + top(u) * s * 1.2);
      c.stroke();
    });
    c.globalCompositeOperation = 'source-over';
    c.lineWidth = 1.8;
    c.strokeStyle = '#FFFFFF';
    c.beginPath();
    for (let i = -1; i <= 30; i++) c.lineTo((i / 30) * 134, mid(i / 30));
    c.stroke();
    return C;
  });

export const EFFECTS: Record<EffectName, Effect> = {
  none: {},
  halo: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 7, t * 0.6, p, R, 0.45 * k);
    },
  },
  film: {
    b(c: Ctx, t: number, p: Palette) {
      c.save();
      c.translate(0, 290);
      c.scale(1, 1.45);
      dot(
        c,
        0,
        0,
        262,
        p[0],
        0.34 + 0.03 * Math.sin(t * 7) + 0.04 * (noise(Math.floor(t * 9)) - 0.5),
      );
      c.restore();
    },
    f(c: Ctx, t: number, p: Palette) {
      steps(20).forEach((i) => {
        const u = (t * 0.035 + noise(i)) % 1;
        dot(
          c,
          (noise(i + 4) - 0.5) * 470 + Math.sin(t * 0.4 + i) * 22,
          620 - u * 720,
          4 + noise(i) * 3,
          p[0],
          Math.sin(u * Math.PI) * 0.55,
        );
      });
    },
  },
  shine: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      c.save();
      c.translate(0, 270);
      c.scale(1, 1.25);
      steps(28).forEach((i) =>
        beam(
          c,
          0,
          0,
          (i * TAU) / 28 + t * 0.09 * (i % 2 ? 1 : -1),
          300 + 50 * Math.sin(t * 1.3 + i * 2),
          i % 2 ? 13 : 24,
          i % 3 ? p[0] : mix(p[0], WHITE, 0.6),
          0.75 * k,
        ),
      );
      c.restore();
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      twinkles(c, F, t, 16, p[0], 30, 2.2);
    },
  },
  fire: {
    band: [6, 0.35],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 6, t, p, R, 1.9 * k, 1);
    },
    f(c: Ctx, t: number, p: Palette) {
      ink.tint = null;
      embers(c, t, 22, [p[0], '#FFFFFF', p[p.length - 1]], { w: 205, r: 5 });
    },
  },
  hex: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      c.save();
      const cell = path(hexa(0, 0, 23));
      HIVE.forEach(([x, y], i) => {
        const dx = Math.max(0, Math.abs(x) - 178),
          dy = Math.max(0, -y - 6, y - 560),
          d = Math.hypot(dx, dy);
        if (d > 100 || (d === 0 && y > 30 && y < 520 && Math.abs(x) < 140)) return;
        const w = Math.pow(
            0.5 + 0.5 * Math.sin(t * 2.4 - d * 0.05 - y * 0.011 + noise(i) * 0.8),
            3,
          ),
          a = (1 - d / 100) * (0.18 + 0.82 * w) * k;
        c.save();
        c.translate(x, y);
        c.scale(0.72 + 0.28 * w, 0.72 + 0.28 * w);
        c.fillStyle = alpha(p[i % p.length], a * 0.5);
        c.fill(cell);
        c.lineWidth = 2;
        c.strokeStyle = alpha(mix(p[0], WHITE, 0.3), a);
        c.stroke(cell);
        c.restore();
      });
      c.restore();
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      /** A pass of light between five teammates. */ const e = edge(F),
        q = steps(5).map((i) => e[(i * 32 + 12) % 160]),
        u = t * 1.1,
        i = Math.floor(u),
        z = Math.min(1, (u % 1) * 1.6),
        A = i * 32 + 12;
      q.forEach((v, j) => {
        const on = (i + 1) % 5 === j ? z : 0;
        dot(c, v[0], v[1], 20 + on * 22, p[0], 0.7);
        c.fillStyle = '#fff';
        c.beginPath();
        c.arc(v[0], v[1], 4, 0, TAU);
        c.fill();
      });
      steps(16).forEach((j) => {
        const v = e[(((A + Math.max(0, z - j * 0.03) * 32) | 0) + 160 * 50) % 160];
        dot(c, v[0], v[1], 17 - j * 0.8, j ? p[0] : '#FFFFFF', 1 - j / 16);
      });
    },
  },
  spots: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      const [x, y] = lamp(F);
      [1, -1].forEach((s) => {
        steps(3).forEach((i) =>
          beam(
            c,
            s * x,
            y,
            s * (0.02 + i * 0.3 + 0.16 * Math.sin(t * 0.7 + i * 1.4 + s)),
            760,
            74,
            i === 1 ? '#FFFFFF' : mix(p[0], WHITE, 0.35),
            0.62 * k,
          ),
        );
        steps(2).forEach((i) =>
          beam(
            c,
            s * (70 + i * 110),
            664,
            Math.PI + s * (-0.16 - i * 0.2 + 0.2 * Math.sin(t * 0.6 + i + s)),
            560,
            46,
            p[0],
            0.5 * k,
          ),
        );
      });
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      const [x, y] = lamp(F);
      [1, -1].forEach((s) => {
        if (!F.board) {
          dot(c, s * x, y, 62, p[0], 0.9);
          spark(c, s * x, y, 34, p[0], 0.8 + 0.2 * Math.sin(t * 5 + s));
        }
      });
      const e = edge(F),
        k = Math.floor(t * 5);
      steps(3).forEach((i) => {
        const q = e[(noise(k * 3.1 + i * 9) * e.length) | 0];
        spark(
          c,
          q[0] + q[2] * 22,
          q[1] + q[3] * 22,
          26,
          '#FFFFFF',
          noise(k + i * 5) > 0.55 ? 1 - ((t * 5) % 1) : 0,
        );
      });
    },
  },
  /** The wave leaves the spot that was hit and runs along the frame. */
  impact: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      const { T, x, y } = shot(t);
      c.save();
      c.globalCompositeOperation = 'lighter';
      steps(5).forEach((i) => {
        const q = T - i * 0.17;
        if (q < 0) return;
        const a = Math.max(0, 1 - q / 1.6) * k;
        c.lineWidth = 10 * a + 1;
        c.strokeStyle = alpha(i % 2 ? '#FFFFFF' : p[0], a * 0.8);
        c.beginPath();
        c.arc(x, y, q * 340, 0, TAU);
        c.stroke();
      });
      c.restore();
      dot(c, x, y, 190, p[0], Math.max(0, 1 - T * 0.9));
      smoke(c, 7, t * 0.5, p, R, 0.35);
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      const { T, x, y } = shot(t),
        a = Math.max(0, 1 - T * 1.5),
        e = edge(F);
      dot(c, x, y, 90 + T * 90, p[0], a);
      spark(c, x, y, 95, p[0], a);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      steps(18).forEach((i) => {
        const g = (i * TAU) / 18 + noise(i) * 0.2,
          q = Math.min(1, T * 2.2),
          r = 20 + q * (60 + noise(i + 3) * 70);
        c.lineWidth = 4.5 * a;
        c.strokeStyle = alpha(i % 2 ? p[0] : '#FFFFFF', a);
        c.beginPath();
        c.moveTo(x + Math.cos(g) * r * 0.55, y + Math.sin(g) * r * 0.55);
        c.lineTo(x + Math.cos(g) * r, y + Math.sin(g) * r);
        c.stroke();
      });
      let m = 0,
        b = 1e9;
      e.forEach((q, i) => {
        const d = Math.hypot(q[0] - x, q[1] - y);
        if (d < b) {
          b = d;
          m = i;
        }
      });
      const h = T * 62,
        al = Math.max(0, 1 - T * 1.05);
      [1, -1].forEach((s) => {
        for (let j = 0; j < 16; j++) {
          if (h - j < 0) break;
          const q = edgeAt(e, m + s * (h - j)),
            z = edgeAt(e, m + s * (h - j - 1));
          c.lineWidth = 8 * (1 - j / 16);
          c.strokeStyle = alpha(j < 3 ? '#FFFFFF' : p[0], al * (1 - j / 16));
          c.beginPath();
          c.moveTo(q[0], q[1]);
          c.lineTo(z[0], z[1]);
          c.stroke();
        }
      });
      c.restore();
    },
  },
  plume: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 15, t * 0.8, p, R, 0.9 * k);
      const e = edge(F);
      c.save();
      c.globalCompositeOperation = 'lighter';
      steps(26).forEach((i) => {
        const s = i % 2 ? 1 : -1,
          u = (t * (0.05 + noise(i) * 0.05) + noise(i + 11)) % 1,
          q = edgeAt(e, s > 0 ? 80 * (1 - u) : 80 + 80 * u),
          o = 10 + noise(i + 5) * 44;
        dot(
          c,
          q[0] + q[2] * o,
          q[1] + q[3] * o,
          5 + noise(i) * 6,
          i % 3 ? p[0] : WHITE,
          Math.sin(u * Math.PI) * 0.8,
        );
      });
      c.restore();
    },
    f(c: Ctx, t: number, p: Palette) {
      steps(7).forEach((i) => {
        const u = (t * (0.045 + noise(i) * 0.02) + i / 7) % 1,
          s = i % 2 ? 1 : -1,
          sw = Math.sin(t * 0.7 + i * 2.3),
          x = s * (206 + sw * 24),
          y = -70 + u * 660,
          z = 0.42 + noise(i + 3) * 0.26;
        c.save();
        c.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 1.6);
        c.translate(x, y);
        c.rotate(sw * 0.7 + (s > 0 ? 0.5 : 2.6));
        c.scale(z, z * (0.75 + 0.25 * Math.cos(t * 0.9 + i)));
        c.drawImage(plume(p[0]), -71, -30);
        c.restore();
      });
    },
  },
  shield: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      steps(5).forEach((i) => {
        const u = (t * 0.16 + i / 5) % 1,
          a = Math.sin(Math.min(1, u * 1.15) * Math.PI) * k;
        c.setLineDash([44, 9]);
        c.lineDashOffset = (i % 2) * 26;
        ring(c, F, 0.04 + u * 0.36, 13 * (1 - u * 0.5), alpha(p[i % p.length], a * 0.6));
      });
      c.restore();
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      const j = Math.floor(t * 0.9),
        u = (t * 0.9) % 1,
        q = edge(F)[(noise(j * 5.7) * 160) | 0];
      c.save();
      c.globalCompositeOperation = 'lighter';
      steps(3).forEach((i) => {
        const r = Math.max(0, u - i * 0.12) * 80;
        c.lineWidth = 3;
        c.strokeStyle = alpha(p[0], Math.max(0, 1 - u * 1.3));
        c.beginPath();
        steps(6).forEach((h) =>
          c.lineTo(
            q[0] + q[2] * 14 + Math.sin((h * TAU) / 6) * r,
            q[1] + q[3] * 14 + Math.cos((h * TAU) / 6) * r,
          ),
        );
        c.closePath();
        c.stroke();
      });
      c.restore();
    },
  },
  galaxy: {
    band: [12, 0.22],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 12, t, p, R, 1.5 * k, 1);
      steps(70).forEach((i) => {
        const a = noise(i) * TAU + t * (0.03 + noise(i + 2) * 0.04),
          r = 0.95 + noise(i + 5) * 0.5,
          x = Math.cos(a) * 205 * r,
          y = 290 + Math.sin(a) * 330 * r;
        dot(
          c,
          x,
          y,
          i % 9 ? 4 + noise(i + 7) * 4 : 13,
          i % 4 ? '#FFFFFF' : p[i % p.length],
          0.35 + 0.65 * Math.abs(Math.sin(t * (1 + noise(i)) + i)),
        );
      });
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      twinkles(c, F, t, 5, p[0], 24);
    },
  },
  genie: {
    band: [11, 0.2],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 11, t, p, R, 1.15 * k, 1);
      coil(c, t, p, false);
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      coil(c, t, p, true);
      twinkles(c, F, t, 9, p[p.length - 1], 26);
    },
  },
  /** Laurels in old gold: two branches climb around the frame. */
  laurel: {
    band: [7, 0.22],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      const fl = 0.9 + 0.1 * Math.sin(t * 7) * Math.sin(t * 2.3);
      smoke(c, 7, t * 0.35, [p[0], p[1 % p.length], p[0]], R, 0.75 * k * fl);
      const e = edge(F),
        lo = mix(p[1 % p.length], '#1A0D05', 0.35),
        hi = mix(p[0], WHITE, 0.35);
      [1, -1].forEach((s) => {
        c.lineCap = 'round';
        c.lineWidth = 4;
        c.strokeStyle = mix(p[1 % p.length], p[0], 0.35);
        c.beginPath();
        for (let i = 0; i <= 68; i++) {
          const q = edgeAt(e, 80 - s * (i + 3));
          c.lineTo(q[0] + q[2] * 13, q[1] + q[3] * 13);
        }
        c.stroke();
        for (let i = 0; i < 31; i++) {
          const id = 80 - s * (5 + i * 2.15),
            q = edgeAt(e, id),
            z = edgeAt(e, id - s * 1.5),
            a = Math.atan2(z[1] - q[1], z[0] - q[0]),
            sh = Math.pow(0.5 + 0.5 * Math.sin(t * 1.1 - i * 0.32), 6),
            L = 33 - i * 0.35,
            sw = Math.sin(t * 1.2 + i * 0.5) * 0.05;
          [s * 0.62, -s * 0.5].forEach((o, j) => {
            c.save();
            c.translate(q[0] + q[2] * 13, q[1] + q[3] * 13);
            c.rotate(a + o + sw);
            const l = j ? L * 0.72 : L,
              w = l * 0.25,
              g = c.createLinearGradient(0, -w, 0, w);
            g.addColorStop(0, mix(hi, WHITE, sh * 0.7));
            g.addColorStop(0.49, mix(p[0], WHITE, sh * 0.5));
            g.addColorStop(0.51, mix(lo, p[0], 0.25 + sh * 0.4));
            g.addColorStop(1, lo);
            c.fillStyle = g;
            c.beginPath();
            c.moveTo(0, 0);
            c.bezierCurveTo(l * 0.25, -w * 1.25, l * 0.7, -w, l, 0);
            c.bezierCurveTo(l * 0.7, w, l * 0.25, w * 1.25, 0, 0);
            c.fill();
            c.restore();
          });
          if (i % 5 === 2) {
            c.fillStyle = hi;
            c.beginPath();
            c.arc(q[0] + q[2] * 22, q[1] + q[3] * 22, 3.6, 0, TAU);
            c.fill();
          }
        }
      });
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      steps(22).forEach((i) => {
        const u = (t * 0.04 + noise(i)) % 1;
        dot(
          c,
          (noise(i + 4) - 0.5) * 500 + Math.sin(t * 0.4 + i) * 20,
          620 - u * 720,
          5 + noise(i) * 5,
          i % 3 ? p[0] : '#FFF3D2',
          Math.sin(u * Math.PI) * (0.45 + 0.3 * Math.sin(t * 2 + i)),
        );
      });
      twinkles(c, F, t, 4, p[0], 22, 1);
    },
  },
  /** A diamond's glints: light ripples as at the bottom of water. */
  caustic: {
    band: [17, 0.28],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 17, t, [p[0], p[1 % p.length], WHITE], R, 1.7 * k, 1);
      smoke(c, 7, t * 0.6, p, R, 0.4 * k);
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      twinkles(c, F, t, 7, p[0], 26);
    },
  },
  /** Speed: light shoots up along the card. */
  speed: {
    band: [19, 0.25],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 19, t, p, R, 1.9 * k, 1);
      smoke(c, 7, t * 1.6, p, R, 0.3 * k);
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      const e = edge(F);
      steps(14).forEach((i) => {
        const s = i % 2 ? 1 : -1,
          u = (t * (0.35 + noise(i) * 0.3) + noise(i + 11)) % 1,
          o = 3 + noise(i + 5) * 26;
        for (let j = 0; j < 12; j++) {
          const h = u - j * 0.011;
          if (h < 0) break;
          const q = edgeAt(e, s > 0 ? 80 * (1 - h) : 80 + 80 * h);
          dot(
            c,
            q[0] + q[2] * o,
            q[1] + q[3] * o,
            11 - j * 0.8,
            j ? p[0] : '#FFFFFF',
            (1 - j / 12) * Math.sin(u * Math.PI),
          );
        }
      });
    },
  },
  foil: {
    band: [18, 0.12],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, ink.dyed ? 7 : 18, t * (ink.dyed ? 1.6 : 1), p, R, (ink.dyed ? 1.9 : 1.25) * k, 1);
      if (ink.dyed) foilEdge(c, edge(F), t, [p[0], WHITE, p[1 % p.length]], 0.5 * k);
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      twinkles(c, F, t, 9, WHITE, 26);
    },
  },
  /** Grass: the card stands in the pitch and blades climb its sides. */
  grass: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 7, t * 0.4, p, R, 0.35 * k);
      const e = edge(F);
      steps(230).forEach((i) => {
        const q = edgeAt(e, noise(i) * 160),
          h = Math.min(1, Math.max(0, (q[1] + 40) / 600)),
          w = Math.pow(h, 1.6);
        if (q[3] > 0.75 || h < 0.12) return;
        const s = Math.sign(q[0]) || 1;
        blade(
          c,
          q[0] - q[2] * 6,
          q[1] + 10,
          s * (0.35 + noise(i + 2) * 0.5),
          -0.95,
          12 + w * (38 + noise(i + 5) * 34),
          2 + w * 2.4,
          Math.sin(t * 1.5 + q[1] * 0.012 + i * 0.2) * (3 + w * 7),
          mix(p[1 % p.length], '#02140A', 0.5),
          mix(p[0], i % 3 ? p[1 % p.length] : WHITE, 0.3),
        );
      });
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      const e = edge(F).filter((q) => q[3] > 0.5);
      steps(150).forEach((i) => {
        const q = e[(noise(i + 50) * e.length) | 0],
          r = noise(i + 9);
        blade(
          c,
          q[0] + (noise(i) - 0.5) * 10,
          q[1] + 13 - r * 5,
          (noise(i + 4) - 0.5) * 0.5,
          -1,
          17 + r * 27,
          2.2 + r * 1.5,
          Math.sin(t * 1.5 + q[0] * 0.02) * 6,
          mix(p[1 % p.length], '#02140A', 0.45),
          mix(p[0], i % 4 ? p[1 % p.length] : WHITE, 0.28),
        );
      });
      steps(8).forEach((i) => {
        const u = (t * 0.11 + noise(i)) % 1,
          x = (i % 2 ? 1 : -1) * (150 + noise(i + 3) * 75) + Math.sin(t + i) * 16,
          y = 600 - u * 420;
        c.save();
        c.globalAlpha = Math.sin(u * Math.PI);
        c.translate(x, y);
        c.rotate(t * 1.6 + i * 2);
        blade(c, 0, 7, 0, -1, 14, 1.8, 3, p[1 % p.length], mix(p[0], WHITE, 0.3));
        c.restore();
      });
    },
  },
  stars: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 7, t * 0.4, p, R, 0.6 * k, 1);
      steps(80).forEach((i) => {
        const x = (noise(i) - 0.5) * 550,
          y = -150 + noise(i + 31) * 800;
        dot(
          c,
          x,
          y,
          i % 8 ? 5 : 15,
          i % 3 ? '#FFFFFF' : p[0],
          0.25 + 0.75 * Math.abs(Math.sin(t * (0.6 + noise(i + 2)) + i)),
        );
      });
      steps(3).forEach((i) => {
        const u = (t * 0.3 + i / 3) % 1,
          j = Math.floor(t * 0.3 + i / 3),
          x = -300 + noise(j * 3 + i) * 200 + u * 460,
          y = -150 + noise(j + i * 7) * 420 + u * 250;
        steps(18).forEach((q) =>
          dot(
            c,
            x - q * 9,
            y - q * 4.9,
            10 - q * 0.45,
            q ? p[0] : '#FFFFFF',
            (1 - q / 18) * Math.sin(u * Math.PI),
          ),
        );
      });
    },
  },
  flare: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      const q = p.length > 1 ? p : [p[0], p[0]];
      smoke(c, 14, t, [q[0], q[1], q[1]], R, 1.9 * k, 1);
    },
    f(c: Ctx, t: number, p: Palette) {
      [-1, 1].forEach((s, i) => {
        const x = s * 196,
          y = 604,
          col = p[i % p.length];
        dot(c, x, y, 80 + 14 * Math.sin(t * 13 + i), col, 1);
        dot(c, x, y, 26, '#FFFFFF', 1);
        steps(9).forEach((j) => {
          const u = (t * 1.4 + j / 9) % 1;
          dot(
            c,
            x + (noise(j + Math.floor(t * 1.4 + j / 9) * 3) - 0.5) * 90 * u,
            y - u * 90 + u * u * 70,
            6 * (1 - u) + 2,
            col,
            1 - u,
          );
        });
      });
    },
  },

  /** Cold: an icy vapour falls and frost catches on the frame. */
  frost: {
    band: [16, 0.62],
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 15, t, ink.dyed ? p : ['#BFE6FF', p[0], p[p.length - 1]], R, 1.15 * k, 1);
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      const e = edge(F);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineWidth = 5;
      c.strokeStyle = 'rgba(225,244,255,.35)';
      c.stroke(shape(F.o, F.r ?? 9));
      c.restore();
      steps(30).forEach((i) => {
        const u = (t * 0.06 + noise(i)) % 1,
          x = (i % 2 ? 1 : -1) * (160 + noise(i + 6) * 85) + Math.sin(t * 0.7 + i) * 12;
        dot(c, x, -70 + u * 690, 4 + noise(i) * 5, '#FFFFFF', Math.sin(u * Math.PI) * 0.95);
      });
      steps(7).forEach((i) => {
        const q = edgeAt(e, 80 + (i % 2 ? 1 : -1) * (8 + i * 7));
        dot(c, q[0], q[1] + 16, 60, '#CFEBFF', 0.2 + 0.08 * Math.sin(t + i));
      });
    },
  },
  ecg: {
    b(c: Ctx, t: number, p: Palette, F: FrameArt, R: Plate, k: number) {
      smoke(c, 7, t * 0.5, p, R, 0.3);
    },
    f(c: Ctx, t: number, p: Palette, F: FrameArt) {
      const e = edge(F),
        n = 160,
        wv = (u: number) => {
          u = ((u % 1) + 1) % 1;
          return u < 0.1
            ? Math.sin(u * 31) * 4
            : u < 0.16
              ? -9
              : u < 0.22
                ? 46
                : u < 0.28
                  ? -20
                  : u < 0.4
                    ? Math.sin((u - 0.28) * 26) * 8
                    : 0;
        };
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineJoin = 'round';
      [0, 80].forEach((o) => {
        const h = (t * 34 + o) % n;
        for (const [w, col, a] of [
          [12, p[0], 0.2],
          [5, p[0], 0.75],
          [2, '#FFFFFF', 1],
        ] as const) {
          c.lineWidth = w;
          for (let k = 0; k < 62; k += 2) {
            c.strokeStyle = alpha(col, a * (1 - k / 62));
            c.beginPath();
            for (let j = 0; j <= 2; j++) {
              const i = h - k - j,
                q = e[(Math.floor(i) + n * 9) % n],
                d = 7 + wv(Math.floor(i + n * 9) / 26);
              c.lineTo(q[0] + q[2] * d, q[1] + q[3] * d);
            }
            c.stroke();
          }
        }
        const q = e[Math.floor(h) % n];
        dot(c, q[0] + q[2] * 7, q[1] + q[3] * 7, 26, '#FFFFFF', 1);
      });
      c.restore();
    },
  },
};
