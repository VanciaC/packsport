import {
  DISPLAY,
  ink,
  NAVY,
  steps,
  TAU,
  noise,
  tinted,
  alpha,
  tintedAlpha,
  mix,
  path,
  lerp,
  dot,
  beam,
  line,
  shot,
} from './canvas';
import { wash } from './shader';
import type { BackgroundArt, Ctx, FrameArt } from './types';

/** The figures of the sky: their stars, then the lines between them. */
const CONSTELLATIONS = [
  [
    // A ball.
    steps(12)
      .map((i) => [Math.cos((i * TAU) / 12) * 112, 200 + Math.sin((i * TAU) / 12) * 112])
      .concat(
        steps(5).map((i) => [Math.sin((i * TAU) / 5) * 44, 200 - Math.cos((i * TAU) / 5) * 44]),
      )
      .concat(
        steps(5).map((i) => [Math.sin((i * TAU) / 5) * 80, 200 - Math.cos((i * TAU) / 5) * 80]),
      ),
    steps(12)
      .map((i) => [i, (i + 1) % 12])
      .concat(
        steps(5).map((i) => [12 + i, 12 + ((i + 1) % 5)]),
        steps(5).map((i) => [12 + i, 17 + i]),
        [
          [17, 9],
          [18, 11],
          [18, 0],
          [19, 2],
          [19, 1],
          [20, 4],
          [20, 5],
          [21, 7],
          [21, 8],
          [17, 10],
        ],
      ),
  ],
  [
    // The cup.
    [
      [-72, 90],
      [72, 90],
      [-66, 150],
      [66, 150],
      [-44, 200],
      [44, 200],
      [-16, 232],
      [16, 232],
      [-14, 270],
      [14, 270],
      [-46, 296],
      [46, 296],
      [-56, 318],
      [56, 318],
      [-108, 104],
      [108, 104],
      [-112, 150],
      [112, 150],
      [-78, 186],
      [78, 186],
      [0, 128],
      [0, 176],
    ],
    [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 5],
      [4, 6],
      [5, 7],
      [6, 8],
      [7, 9],
      [8, 10],
      [9, 11],
      [10, 11],
      [10, 12],
      [11, 13],
      [12, 13],
      [0, 14],
      [14, 16],
      [16, 18],
      [18, 4],
      [1, 15],
      [15, 17],
      [17, 19],
      [19, 5],
      [20, 21],
    ],
  ],
  [
    // An overhead kick.
    [
      [-66, 270],
      [-40, 246],
      [-58, 222],
      [-80, 236],
      [-10, 236],
      [26, 214],
      [50, 244],
      [92, 262],
      [58, 176],
      [80, 118],
      [104, 100],
      [-34, 290],
      [-78, 312],
      [-14, 196],
      [-34, 164],
      [112, 60],
      [130, 48],
      [146, 62],
      [138, 82],
      [118, 82],
      [40, 226],
      [96, 274],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [1, 4],
      [4, 5],
      [5, 20],
      [20, 6],
      [6, 7],
      [7, 21],
      [5, 8],
      [8, 9],
      [9, 10],
      [4, 11],
      [11, 12],
      [4, 13],
      [13, 14],
      [15, 16],
      [16, 17],
      [17, 18],
      [18, 19],
      [19, 15],
    ],
  ],
];

/** A tapered limb, for the silhouettes: no stick figures. */
function limb(c: Ctx, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1),
    s = Math.sin(a),
    k = Math.cos(a);
  c.beginPath();
  c.moveTo(x1 + s * r1, y1 - k * r1);
  c.lineTo(x2 + s * r2, y2 - k * r2);
  c.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2);
  c.lineTo(x1 - s * r1, y1 + k * r1);
  c.arc(x1, y1, r1, a + Math.PI / 2, a + Math.PI * 1.5);
  c.fill();
}

/** A fan seen from behind, from the chest to the hands. k: 0 arms up, 1 a stretched scarf, 2 a raised fist, 3 a phone, 4 hands in the air. */
function fan(
  c: Ctx,
  x: number,
  y: number,
  s: number,
  k: number,
  i: number,
  t: number,
  fill: string,
  col: string,
) {
  const b = Math.sin(t * 3.1 + i * 1.7),
    j = Math.abs(b) * 5;
  c.save();
  c.translate(x, y - j * s);
  c.scale(s * (i % 2 ? 1 : -1), s);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(-31, 70);
  c.bezierCurveTo(-34, 30, -36, 12, -24, 5);
  c.quadraticCurveTo(-12, 0, -7, -5);
  c.lineTo(7, -5);
  c.quadraticCurveTo(12, 0, 24, 5);
  c.bezierCurveTo(36, 12, 34, 30, 31, 70);
  c.fill();
  c.beginPath();
  c.ellipse(0, -19, 10.5, 13.5, b * 0.08, 0, TAU);
  c.fill();
  if (i % 5 === 1) {
    c.beginPath();
    c.ellipse(0, -25, 12, 9, 0, Math.PI, TAU);
    c.fill();
    c.fillRect(0, -27, 17, 3.5);
  }
  if (i % 5 === 3) {
    c.beginPath();
    c.arc(0, -24, 14, 0, TAU);
    c.fill();
  }
  const arm = (q: number, ex: number, ey: number, hx: number, hy: number) => {
    limb(c, q * 25, 14, 8, q * ex, ey, 6);
    limb(c, q * ex, ey, 6, q * hx, hy, 4.2);
    c.beginPath();
    c.ellipse(q * hx, hy - 4, 5, 6.5, 0, 0, TAU);
    c.fill();
  };
  if (k === 0) {
    arm(1, 39, -12, 32 + b * 4, -46);
    arm(-1, 39, -14, 30 - b * 4, -48);
  }
  if (k === 1) {
    arm(1, 40, -14, 37, -45);
    arm(-1, 40, -14, 37, -45);
    const g = c.createLinearGradient(-48, 0, 48, 0);
    steps(6).forEach((q) => {
      g.addColorStop(q / 6, q % 2 ? col : '#F4F6FF');
      g.addColorStop((q + 0.99) / 6, q % 2 ? col : '#F4F6FF');
    });
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-50, -58);
    c.quadraticCurveTo(0, -48 + b * 5, 50, -58);
    c.lineTo(50, -44);
    c.quadraticCurveTo(0, -34 + b * 5, -50, -44);
    c.fill();
    c.fillStyle = fill;
  }
  if (k === 2) {
    arm(1, 36, -16, 30 + b * 3, -52);
    arm(-1, 38, 38, 30, 62);
  }
  if (k === 3) {
    arm(1, 34, -8, 20, -34);
    arm(-1, 38, 38, 30, 62);
  }
  if (k === 4) {
    arm(1, 46, -8, 54 + b * 6, -38);
    arm(-1, 46, -8, 54 - b * 6, -38);
  }
  c.restore();
}

export const BACKGROUNDS: Record<string, BackgroundArt> = {
  CLASSIC: {
    draw(c: Ctx, t: number, f: FrameArt & { col: string }) {
      const g = c.createLinearGradient(0, -20, 0, 600);
      // In the player's colour when they chose one, else night blue.
      g.addColorStop(0, ink.dyed ? mix(NAVY, f.col, 0.42) : '#26356F');
      g.addColorStop(0.55, ink.dyed ? mix(NAVY, f.col, 0.2) : '#16204A');
      g.addColorStop(1, '#0B1230');
      c.fillStyle = g;
      c.fillRect(-200, -20, 400, 640);
      if (f.plain) return;
      c.fillStyle = tintedAlpha(f.col, 0.07);
      c.fill(path('M-200 60L200 -60V60L-200 180Z'));
      c.fill(path('M-200 210L200 90V120L-200 240Z'));
    },
  },
  STANDS: {
    draw(c: Ctx, t: number, f: FrameArt & { col: string }) {
      const g = c.createLinearGradient(0, -20, 0, 420);
      g.addColorStop(0, '#070512');
      g.addColorStop(0.55, tintedAlpha(f.col, 0.5));
      g.addColorStop(1, '#080510');
      c.fillStyle = g;
      c.fillRect(-200, -20, 400, 640);
      wash(c, 4, t, 0.75);
      /** Flares. */
      [
        [-118, 96],
        [40, 66],
        [134, 112],
      ].forEach(([x, y], i) => {
        const k = 0.85 + 0.15 * Math.sin(t * 13 + i * 3);
        dot(c, x, y, 150 * k, '#FF4A2E', 0.75);
        dot(c, x, y, 46 * k, '#FFD0A0', 1);
      });
      /** Large waving flags. */
      [
        [-150, 214, 1, 0],
        [150, 222, -1, 2],
        [34, 196, 1, 4],
      ].forEach(([x, y, s, o]) => {
        line(c, `M${x} ${y}L${x + s * 14} ${y - 176}`, 3.5, '#0A0714');
        const X = x + s * 14,
          Y = y - 174;
        for (let j = 0; j < 16; j++) {
          const w = (q: number) => Math.sin(t * 3.4 - q * 0.42 + o) * (q * 0.75),
            h = 66 - j * 0.8;
          c.fillStyle = ((j / 5) | 0) % 2 ? '#F4F6FF' : tintedAlpha(f.col, 1);
          c.globalAlpha = 0.92;
          c.beginPath();
          c.moveTo(X + s * j * 6, Y + w(j));
          c.lineTo(X + s * (j + 1.15) * 6, Y + w(j + 1));
          c.lineTo(X + s * (j + 1.15) * 6, Y + h + w(j + 1));
          c.lineTo(X + s * j * 6, Y + h + w(j));
          c.fill();
          c.fillStyle = `rgba(0,0,0,${0.16 + 0.16 * Math.sin(t * 3.4 - j * 0.42 + o + 1)})`;
          c.fill();
        }
        c.globalAlpha = 1;
      });
      /** The crowd, from the misty back to the first row, each body edged with light. */
      for (let r = 0; r < 8; r++) {
        const s = 0.34 + r * 0.12,
          y = 118 + r * 37,
          n = Math.ceil(250 / (58 * s)),
          q = r / 7,
          fill = mix(
            mix('#3A1020', f.col.startsWith('#') ? f.col : '#FF7A2E', 0.35),
            '#05030B',
            0.25 + q * 0.72,
          );
        for (let i = -n; i <= n; i++) {
          const id = i + r * 31 + 400,
            x = i * 58 * s + (r % 2) * 29 * s + (noise(id) - 0.5) * 16 * s,
            k = [0, 2, 4, 1, 0, 3, 4, 2, 0, 1][(noise(id + 7) * 10) | 0];
          fan(c, x, y - 2.2, s, k, id, t, mix(tinted(f.col), '#05030B', 0.22 + q * 0.3), f.col);
          fan(c, x, y, s, k, id, t, fill, tintedAlpha(f.col, 1));
          if (k === 3) {
            const fl = noise(Math.floor(t * 3) + id) > 0.8;
            dot(
              c,
              x + (id % 2 ? 1 : -1) * 20 * s,
              y - 38 * s,
              fl ? 40 : 13,
              '#FFFFFF',
              fl ? 1 : 0.8,
            );
          }
        }
        if (r === 3) {
          const m = c.createLinearGradient(0, 150, 0, 300);
          m.addColorStop(0, tintedAlpha(f.col, 0));
          m.addColorStop(0.6, tintedAlpha(f.col, 0.2));
          m.addColorStop(1, tintedAlpha(f.col, 0));
          c.fillStyle = m;
          c.fillRect(-200, 150, 400, 150);
        }
      }
      const bas = c.createLinearGradient(0, 400, 0, 450);
      bas.addColorStop(0, 'rgba(5,3,11,0)');
      bas.addColorStop(1, '#05030B');
      c.fillStyle = bas;
      c.fillRect(-200, 400, 400, 220);
      steps(34).forEach((i) => {
        const u = (t * (0.1 + noise(i) * 0.1) + noise(i + 4)) % 1;
        dot(
          c,
          (noise(i + 9) - 0.5) * 360 + Math.sin(t + i) * 12,
          330 - u * 340,
          5 + noise(i) * 4,
          '#FFC58A',
          Math.sin(u * Math.PI) * 0.9,
        );
      });
    },
  },
  ALBUM: {
    draw(c: Ctx, t: number, f: FrameArt & { col: string }) {
      const k = Math.floor(t * 9),
        sh = (noise(k) - 0.5) * 1.4,
        sep = (a: number) => `rgba(232,208,158,${a})`;
      c.save();
      c.translate(sh, (noise(k + 3) - 0.5) * 1.4);
      const g = c.createLinearGradient(0, -20, 0, 300);
      g.addColorStop(0, '#8E7344');
      g.addColorStop(1, '#CDB27A');
      c.fillStyle = g;
      c.fillRect(-210, -30, 420, 660);
      steps(5).forEach((i) =>
        dot(c, -170 + i * 85 + ((t * 2) % 20), 26 + (i % 2) * 26, 90, '#F3E2B8', 0.28),
      );
      /** An old wooden stand: its pediment, posts, and rows full of caps. */
      c.fillStyle = '#3A2813';
      c.fill(path('M-200 92L-64 78L0 30L64 78L200 92V112H-200Z'));
      c.fillStyle = '#5E4522';
      c.fill(path('M-44 80L0 47L44 80Z'));
      line(c, 'M0 30V-2', 3, '#3A2813');
      c.fillStyle = '#3A2813';
      c.fill(
        path(`M0 -2Q16 ${-8 + 3 * Math.sin(t * 3)} 32 0V16Q16 ${9 + 3 * Math.sin(t * 3)} 0 15Z`),
      );
      c.fillStyle = '#2A1C0D';
      c.fillRect(-210, 110, 420, 154);
      for (let r = 0; r < 8; r++)
        for (let i = -19; i <= 19; i++) {
          const id = i + r * 41,
            x = i * 10.5 + (r % 2) * 5,
            y = 126 + r * 17 + Math.sin(t * 2 + id) * 0.7;
          c.fillStyle = `rgba(${196 + noise(id) * 44},${164 + noise(id + 1) * 40},${108 + noise(id + 2) * 40},${0.55 + r * 0.05})`;
          c.beginPath();
          c.arc(x, y, 3.9, 0, TAU);
          c.fill();
          c.fillStyle = '#241709';
          c.beginPath();
          c.ellipse(x, y - 2.8, 5, 2.7, 0, 0, TAU);
          c.fill();
        }
      steps(6).forEach((i) => {
        c.fillStyle = '#3A2813';
        c.fillRect(-186 + i * 73, 108, 5, 158);
      });
      c.fillStyle = '#C9AC70';
      c.fillRect(-210, 262, 420, 15);
      c.fillStyle = '#3A2813';
      c.fillRect(-210, 276, 420, 3);
      /** The pitch, a wooden goal and chalk lines. */
      const h = c.createLinearGradient(0, 278, 0, 620);
      h.addColorStop(0, '#8A7340');
      h.addColorStop(1, '#4A3817');
      c.fillStyle = h;
      c.fillRect(-210, 279, 420, 360);
      steps(6).forEach((i) => {
        c.fillStyle = 'rgba(40,28,10,.14)';
        c.beginPath();
        c.moveTo(-40 + i * 16 - 8, 279);
        c.lineTo(-40 + i * 16, 279);
        c.lineTo(-420 + i * 168, 640);
        c.lineTo(-504 + i * 168, 640);
        c.fill();
      });
      line(c, 'M-210 330H210M-130 279L-190 420H190L130 279', 2.5, sep(0.75));
      c.save();
      c.globalAlpha = 0.5;
      steps(13).forEach((i) => line(c, `M${-72 + i * 12} 206L${-64 + i * 10.7} 284`, 1, sep(0.8)));
      steps(6).forEach((i) => line(c, `M-72 ${214 + i * 13}H72`, 1, sep(0.7)));
      c.restore();
      line(c, 'M-74 288V204H74V288', 5, '#F0DDAE');
      c.restore();
      /** The film: grain, scratches, dust and burnt corners. */
      steps(110).forEach((i) => {
        const a = noise(i + k * 3);
        c.fillStyle = i % 2 ? `rgba(255,240,205,${0.26 * a})` : `rgba(30,18,6,${0.3 * a})`;
        c.fillRect(
          (noise(i * 2 + k) - 0.5) * 400,
          noise(i * 3 + k * 5) * 620 - 10,
          1 + a * 2.4,
          1 + a * 2.4,
        );
      });
      steps(3).forEach((i) => {
        if (noise(Math.floor(t * 4) + i * 7) > 0.45) {
          c.fillStyle = 'rgba(255,243,214,.3)';
          c.fillRect(
            (noise(Math.floor(t * 4) + i * 3) - 0.5) * 330 + (noise(k + i) - 0.5) * 3,
            -20,
            1.3,
            640,
          );
        }
      });
      if (noise(k + 11) > 0.8)
        line(
          c,
          `M${(noise(k) - 0.5) * 300} ${noise(k + 1) * 250}q12 -14 22 4t14 10`,
          1.6,
          'rgba(30,18,6,.6)',
        );
      c.fillStyle = `rgba(30,18,6,${0.05 + 0.1 * noise(k + 2)})`;
      c.fillRect(-200, -20, 400, 640);
      const v = c.createRadialGradient(0, 230, 130, 0, 280, 370);
      v.addColorStop(0, 'rgba(30,18,6,0)');
      v.addColorStop(1, 'rgba(22,12,3,.94)');
      c.fillStyle = v;
      c.fillRect(-200, -20, 400, 640);
    },
  },
  ETERNAL_SHIRTS: {
    myth: 1,
    draw(c: Ctx, t: number) {
      const g = c.createLinearGradient(0, -20, 0, 620);
      g.addColorStop(0, '#2B170C');
      g.addColorStop(1, '#0D0705');
      c.fillStyle = g;
      c.fillRect(-200, -20, 400, 640);
      steps(9).forEach((i) => {
        c.fillStyle = `rgba(255,190,110,${i % 2 ? 0.035 : 0.07})`;
        c.fillRect(-200 + i * 45, -20, 43, 640);
      });
      const SH = 'M-13 -35Q0 -25 13 -35L24 -31L46 -14L35 6L25 -1V38H-25V-1L-35 6L-46 -14L-24 -31Z',
        num = ['10', '9', '7', '5', '11', '8', '4', '6', '3'],
        body = path(SH),
        cr = tintedAlpha('#F6E3B6', 1),
        go = tintedAlpha('#D9A04A', 1),
        br = tintedAlpha('#7A3E1C', 1);
      for (let r = 0; r < 4; r++)
        [-1, 0, 1].forEach((q, j) => {
          const i = r * 3 + j,
            x = q * 113,
            y = 62 + r * 138,
            w = 52,
            h = 62,
            l = 0.72 + 0.28 * Math.sin(t * 0.7 + i * 1.9);
          /** A gilded wooden case, lit by its lamp. */
          c.fillStyle = 'rgba(0,0,0,.45)';
          c.fillRect(x - w + 3, y - h + 6, w * 2, h * 2);
          const b = c.createLinearGradient(x - w, y - h, x + w, y + h);
          b.addColorStop(0, tintedAlpha('#FFE2A0', 1));
          b.addColorStop(0.3, tintedAlpha('#9A6228', 1));
          b.addColorStop(0.55, tintedAlpha('#F0C877', 1));
          b.addColorStop(1, tintedAlpha('#6A3A16', 1));
          c.fillStyle = b;
          c.fillRect(x - w, y - h, w * 2, h * 2);
          c.fillStyle = '#1A0E08';
          c.fillRect(x - w + 5, y - h + 5, w * 2 - 10, h * 2 - 10);
          c.save();
          c.beginPath();
          c.rect(x - w + 5, y - h + 5, w * 2 - 10, h * 2 - 10);
          c.clip();
          const z = c.createRadialGradient(x, y - h, 4, x, y - h + 10, 120);
          z.addColorStop(0, tintedAlpha('#FFE7B0', 0.95 * l));
          z.addColorStop(0.45, tintedAlpha('#E09A48', 0.42 * l));
          z.addColorStop(1, 'rgba(20,10,4,0)');
          c.fillStyle = z;
          c.fillRect(x - w, y - h, w * 2, h * 2);
          c.translate(x, y + 3);
          c.rotate(Math.sin(t * 0.8 + i * 1.3) * 0.018);
          c.fillStyle = 'rgba(0,0,0,.4)';
          c.save();
          c.translate(3, 5);
          c.fill(body);
          c.restore();
          c.fillStyle = [br, cr, go][i % 3];
          c.fill(body);
          c.save();
          c.clip(body);
          c.fillStyle = [cr, br, br][i % 3];
          if (i % 5 === 0) steps(4).forEach((k) => c.fillRect(-39 + k * 21, -40, 10, 90));
          if (i % 5 === 1) c.fillRect(0, -40, 60, 90);
          if (i % 5 === 2) steps(3).forEach((k) => c.fillRect(-50, -30 + k * 26, 100, 12));
          if (i % 5 === 3) c.fill(path('M-48 -38H-28L40 40H14Z'));
          if (i % 5 === 4) c.fillRect(-50, -12, 100, 20);
          steps(5).forEach((k) => {
            const X = -26 + k * 13,
              f = c.createLinearGradient(X - 5, 0, X + 6, 3);
            f.addColorStop(0, 'rgba(0,0,0,0)');
            f.addColorStop(0.5, k % 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.26)');
            f.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = f;
            c.fillRect(X - 6, -34, 13, 76);
          });
          c.restore();
          line(c, 'M-13 -35Q0 -25 13 -35', 3.2, go);
          c.textAlign = 'center';
          c.font = `34px ${DISPLAY}`;
          c.lineJoin = 'round';
          c.lineWidth = 5;
          c.strokeStyle = '#1A0E08';
          c.strokeText(num[(i * 4) % 9], 0, 25);
          c.fillStyle = '#FFF1CF';
          c.fillText(num[(i * 4) % 9], 0, 25);
          c.restore();
          /** A reflection crosses the cases. */
          const sx = ((((t * 0.16 - i * 0.07) % 1) + 1) % 1) * 3 - 1;
          c.save();
          c.beginPath();
          c.rect(x - w + 5, y - h + 5, w * 2 - 10, h * 2 - 10);
          c.clip();
          c.fillStyle = 'rgba(255,244,214,.17)';
          c.beginPath();
          const X = x + sx * w * 1.6;
          c.moveTo(X, y - h);
          c.lineTo(X + 26, y - h);
          c.lineTo(X - 14, y + h);
          c.lineTo(X - 40, y + h);
          c.fill();
          c.restore();
          dot(c, x, y - h + 1, 46, '#FFD894', 0.8 * l);
          c.fillStyle = tintedAlpha('#F0C877', 1);
          c.fillRect(x - 15, y - h - 3, 30, 5);
        });
      steps(26).forEach((i) => {
        const u = (t * 0.04 + noise(i)) % 1;
        dot(
          c,
          (noise(i + 6) - 0.5) * 370 + Math.sin(t * 0.4 + i) * 12,
          620 - u * 660,
          4 + noise(i) * 4,
          '#FFE3B0',
          Math.sin(u * Math.PI) * 0.7,
        );
      });
      const v = c.createRadialGradient(0, 230, 150, 0, 270, 390);
      v.addColorStop(0, 'rgba(10,5,2,0)');
      v.addColorStop(1, 'rgba(10,5,2,.75)');
      c.fillStyle = v;
      c.fillRect(-200, -20, 400, 640);
    },
  },
  CHAMPIONS_TUNNEL: {
    myth: 1,
    draw(c: Ctx, t: number) {
      c.fillStyle = '#03100F';
      c.fillRect(-200, -20, 400, 640);
      c.save();
      c.translate(0, 196);
      /** The stadium at the end of the tunnel. */
      c.fillStyle = tintedAlpha('#0E8F6A', 0.9);
      c.fillRect(-70, 14, 140, 60);
      c.fillStyle = tintedAlpha('#BFFFE8', 0.9);
      c.fillRect(-70, -62, 140, 76);
      dot(c, 0, -8, 250, '#4DFFB8', 1);
      dot(c, 0, -8, 120, '#FFFFFF', 1);
      steps(14).forEach((i) =>
        beam(
          c,
          0,
          0,
          (i * TAU) / 14 + t * 0.05,
          460,
          26,
          i % 2 ? '#4DFFB8' : '#D8FFF0',
          0.35 + 0.12 * Math.sin(t * 1.5 + i * 2),
        ),
      );
      for (let i = 0; i < 13; i++) {
        const z = (i / 13 + t * 0.07) % 1,
          s = 0.16 + Math.pow(z, 2.1) * 1.9,
          a = Math.min(1, z * 4) * (1 - z * 0.25),
          w = 220 * s,
          h = 230 * s;
        c.lineJoin = 'round';
        for (const [lw, al] of [
          [26 * s, 0.12],
          [10 * s, 0.35],
          [3.2 * s, 1],
        ]) {
          c.lineWidth = lw;
          c.strokeStyle = tintedAlpha(i % 3 ? '#2FE8A8' : '#E9FFF6', a * al);
          c.beginPath();
          c.moveTo(-w, h * 1.25);
          c.lineTo(-w, -h * 0.6);
          c.lineTo(-w * 0.62, -h);
          c.lineTo(w * 0.62, -h);
          c.lineTo(w, -h * 0.6);
          c.lineTo(w, h * 1.25);
          c.stroke();
        }
      }
      /** Both teams lined up, as silhouettes. */
      [1, -1].forEach((q) =>
        steps(4).forEach((i) => {
          const s = 0.36 + i * 0.3,
            x = q * (58 + i * 38),
            y = 44 + i * 46,
            b = Math.sin(t * 3 + i * 1.3 + q) * 2 * s;
          c.fillStyle = '#02100E';
          c.beginPath();
          c.arc(x, y - 62 * s + b, 13 * s, 0, TAU);
          c.fill();
          c.beginPath();
          c.roundRect(x - 20 * s, y - 47 * s + b, 40 * s, 62 * s, 12 * s);
          c.fill();
          c.fillRect(x - 15 * s, y + 8 * s, 12 * s, 62 * s);
          c.fillRect(x + 3 * s, y + 8 * s, 12 * s, 62 * s);
          c.lineWidth = 1.6;
          c.strokeStyle = tintedAlpha('#4DFFB8', 0.75);
          c.beginPath();
          c.arc(x, y - 62 * s + b, 13 * s, q > 0 ? 2.2 : -1, q > 0 ? 4.4 : 1);
          c.stroke();
        }),
      );
      c.restore();
    },
  },
  CHECKERS: {
    draw(c: Ctx, t: number, f: FrameArt & { col: string }) {
      for (let j = 0; j < 14; j++)
        for (let i = 0; i < 8; i++)
          if ((i + j) % 2 === 0) {
            const w = 0.5 + 0.5 * Math.sin(t * 1.6 - (i + j) * 0.55);
            c.fillStyle =
              (i * 7 + j * 3) % 5 === 0
                ? tintedAlpha(f.col, 0.25 + 0.75 * w)
                : `rgba(225,232,250,${0.18 + 0.4 * w})`;
            c.fillRect(-180 + i * 45, -10 + j * 45, 44.5, 44.5);
          }
    },
  },
  JERSEY: {
    draw(c: Ctx, t: number, f: FrameArt & { col: string }) {
      c.fillStyle = '#10163A';
      c.fillRect(-190, -20, 380, 640);
      for (let i = 0; i < 5; i++) {
        c.fillStyle = tintedAlpha(f.col, 0.85);
        c.fillRect(-176 + i * 80, -20, 38, 640);
      }
      for (let i = 0; i < 9; i++) {
        const x = -190 + i * 48 + Math.sin(t * 0.6 + i) * 16,
          g = c.createLinearGradient(x - 26, 0, x + 26, 14);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, i % 2 ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.25)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(x - 28, -20, 56, 640);
      }
      const x = -420 + ((t * 0.2) % 1) * 900,
        g = c.createLinearGradient(x, 0, x + 150, 60);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,.5)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(-190, -20, 380, 640);
    },
  },
  FLOODLIGHTS: {
    draw(c: Ctx, t: number) {
      steps(5).forEach((i) =>
        beam(
          c,
          -170 + i * 85,
          -30,
          0.34 * Math.sin(t * 0.55 + i * 1.7),
          700,
          105,
          i % 2 ? '#FFE9A8' : '#CFE2FF',
          0.6,
        ),
      );
      steps(30).forEach((i) =>
        dot(
          c,
          (noise(i) - 0.5) * 360 + Math.sin(t * 0.5 + i) * 14,
          (noise(i + 40) * 640 - t * 12 * (1 + noise(i))) % 640 < 0
            ? ((noise(i + 40) * 640 - t * 12 * (1 + noise(i))) % 640) + 640
            : (noise(i + 40) * 640 - t * 12 * (1 + noise(i))) % 640,
          5,
          '#FFF3CC',
          0.5,
        ),
      );
    },
  },
  AURORA: {
    draw(c: Ctx, t: number) {
      wash(c, 1, t);
    },
  },
  TOP_CORNER: {
    draw(c: Ctx, t: number, f: FrameArt & { col: string }) {
      const S0 = shot(t),
        S1 = shot(t + 0.7),
        fly = S0.T > 2.9,
        U = fly ? S1 : S0,
        hx = U.x * 0.62,
        hy = Math.max(70, U.y * 0.8 + 30),
        T = fly ? S0.T - 2.9 : S0.T + 0.7,
        h = T - 0.7,
        A = h < 0 ? 0 : (h < 0.12 ? h / 0.12 : Math.exp(-(h - 0.12) * 1.7)) * 62,
        wob = h > 0 ? Math.cos(h * 15) * Math.exp(-h * 1.5) : 0;
      const pt = (i: number, j: number) => {
        let x = -200 + i * 28.5,
          y = -20 + j * 29,
          dx = x - hx,
          dy = y - hy,
          d = Math.hypot(dx, dy),
          g = Math.exp((-d * d) / 9500) * A * (0.35 + 0.65 * Math.max(0, 1 - h * 0.5)),
          w = wob * 9 * Math.sin(d * 0.05 - h * 13) * Math.exp(-d * 0.0045);
        return [x - (dx / (d + 30)) * g + w, y - (dy / (d + 30)) * g + w + g * 0.3];
      };
      c.strokeStyle = 'rgba(238,244,255,.72)';
      c.lineWidth = 2.2;
      for (let i = 0; i < 15; i++) {
        c.beginPath();
        for (let j = 0; j < 23; j++) {
          const p = pt(i, j);
          if (j) c.lineTo(p[0], p[1]);
          else c.moveTo(p[0], p[1]);
        }
        c.stroke();
      }
      for (let j = 0; j < 23; j++) {
        c.beginPath();
        for (let i = 0; i < 15; i++) {
          const p = pt(i, j);
          if (i) c.lineTo(p[0], p[1]);
          else c.moveTo(p[0], p[1]);
        }
        c.stroke();
      }
      if (fly) {
        const k = T / 0.7;
        steps(16).forEach((i) => {
          const q = Math.max(0, k - i * 0.025);
          dot(
            c,
            lerp(-40, hx, q),
            lerp(640, hy, q) - Math.sin(q * Math.PI) * 60,
            28 - i * 1.4,
            i < 2 ? '#FFFFFF' : f.col,
            0.8 - i * 0.045,
          );
        });
      } else if (h < 0.8) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = alpha(f.col, 1 - h / 0.8);
        c.lineWidth = 5 - h * 5;
        c.beginPath();
        c.arc(hx, hy, 20 + h * 190, 0, TAU);
        c.stroke();
        c.restore();
        dot(c, hx, hy, 90 + h * 160, '#FFFFFF', 0.9 - h * 1.2);
      }
    },
  },
  NIGHT_PITCH: {
    draw(c: Ctx, t: number) {
      const hz = 120,
        g = c.createLinearGradient(0, hz, 0, 600);
      g.addColorStop(0, '#0C3A22');
      g.addColorStop(1, '#2FA355');
      c.fillStyle = g;
      c.fillRect(-190, hz, 380, 500);
      const pr = (x: number, z: number) => {
        const k = 1 / z;
        return [x * k * 1.0, hz + 470 * k];
      };
      for (let i = -12; i < 12; i += 2) {
        c.fillStyle = `rgba(140,255,170,${0.12 + 0.1 * Math.sin(t * 0.7 + i * 0.5)})`;
        const a = pr(i * 70, 0.95),
          b = pr((i + 1) * 70, 0.95),
          d = pr((i + 1) * 70, 14),
          e = pr(i * 70, 14);
        c.beginPath();
        [a, b, d, e].forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.fill();
      }
      c.strokeStyle = 'rgba(245,255,248,.85)';
      const L = (...q: [number, number][]) => {
        c.lineWidth = 3;
        c.beginPath();
        q.map((p) => pr(...p)).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
      };
      L([-900, 4.2], [900, 4.2]);
      L([-330, 4.2], [-330, 2], [330, 2], [330, 4.2]);
      L([-170, 4.2], [-170, 3], [170, 3], [170, 4.2]);
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI,
          p = pr(Math.cos(a) * 150, 2 - Math.sin(a) * 0.55);
        if (i) c.lineTo(p[0], p[1]);
        else c.moveTo(p[0], p[1]);
      }
      c.stroke();
      const gx = c.createLinearGradient(0, 40, 0, 170);
      gx.addColorStop(0, 'rgba(190,220,255,0)');
      gx.addColorStop(1, 'rgba(190,225,255,.55)');
      c.fillStyle = gx;
      c.fillRect(-190, 40, 380, 88);
      [-120, -40, 40, 120].forEach((x, i) => {
        dot(c, x, 66, 48, '#E4F1FF', 0.9);
        beam(c, x, 66, (i - 1.5) * -0.22 + 0.1 * Math.sin(t * 0.4 + i), 520, 120, '#DDEEFF', 0.2);
      });
      c.save();
      c.globalAlpha *= 0.28;
      wash(c, 4, t * 0.5);
      c.restore();
      steps(34).forEach((i) => {
        const l = (t * 0.09 + noise(i)) % 1;
        dot(
          c,
          (noise(i + 5) - 0.5) * 350,
          580 - l * 300 * noise(i + 8) - noise(i) * 80,
          5,
          '#D6FFE4',
          Math.sin(l * Math.PI) * 0.8,
        );
      });
    },
  },
  LEGEND_SKY: {
    draw(c: Ctx, t: number) {
      steps(70).forEach((i) =>
        dot(
          c,
          (noise(i) - 0.5) * 370,
          noise(i + 80) * 600,
          2 + noise(i + 3) * 4,
          i % 6 ? '#CFE0FF' : '#FFE3A0',
          0.35 + 0.5 * Math.sin(t * 1.5 + i * 3),
        ),
      );
      const T = t / 6,
        n = Math.floor(T) % 3,
        k = T % 1,
        mv = Math.min(1, k / 0.28),
        e = mv * mv * (3 - 2 * mv),
        A = CONSTELLATIONS[(n + 2) % 3][0],
        B = CONSTELLATIONS[n],
        drift = Math.sin(t * 0.4) * 5;
      const p = B[0].map((q, i) => {
        const a = A[i % A.length];
        return [lerp(a[0], q[0], e) * 1.08, lerp(a[1], q[1], e) + drift];
      });
      const ln = Math.max(0, Math.min(1, (k - 0.25) / 0.2)) * Math.min(1, (1 - k) / 0.08);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.lineCap = 'round';
      B[1].forEach(([a, b], i) => {
        const g = Math.max(0, Math.min(1, ln * 2 - i / B[1].length));
        if (!g) return;
        const x = lerp(p[a][0], p[b][0], g),
          y = lerp(p[a][1], p[b][1], g);
        for (const [w, s] of [
          [7, 'rgba(110,160,255,.16)'],
          [1.8, 'rgba(205,225,255,.9)'],
        ] as const) {
          c.lineWidth = w;
          c.strokeStyle = s;
          c.beginPath();
          c.moveTo(p[a][0], p[a][1]);
          c.lineTo(x, y);
          c.stroke();
        }
      });
      c.restore();
      p.forEach((q, i) => dot(c, q[0], q[1], 11 + 3 * Math.sin(t * 3 + i), '#BFD6FF', 1));
    },
  },
  STAR_BIRTH: {
    myth: 1,
    draw(c: Ctx, t: number) {
      wash(c, 2, t, 1.0);
      c.save();
      c.translate(0, 200);
      steps(16).forEach((i) =>
        beam(
          c,
          0,
          0,
          (i * TAU) / 16 + t * 0.07,
          200 + 120 * Math.sin(t + i * 2.1),
          14,
          i % 2 ? '#FFC870' : '#FF8AE2',
          0.38,
        ),
      );
      c.restore();
      steps(22).forEach((i) => {
        const a = noise(i) * TAU,
          l = (t * 0.16 + noise(i + 30) * 0.2) % 1,
          d = l * l * 420;
        dot(
          c,
          Math.cos(a) * d,
          200 + Math.sin(a) * d,
          4 + l * 9,
          i % 3 ? '#FFE3A0' : '#8FE8FF',
          1 - l,
        );
      });
      dot(c, 0, 200, 190, '#FFB84A', 0.8 + 0.2 * Math.sin(t * 2));
      dot(c, 0, 200, 90, '#FFFFFF', 0.8);
    },
  },
  GRAND_FINAL: {
    myth: 1,
    draw(c: Ctx, t: number) {
      const sky = c.createLinearGradient(0, -20, 0, 600);
      sky.addColorStop(0, 'rgba(6,10,34,.9)');
      sky.addColorStop(0.5, 'rgba(10,16,48,.3)');
      sky.addColorStop(1, 'rgba(4,7,20,.9)');
      c.fillStyle = sky;
      c.fillRect(-200, -20, 400, 640);
      /** Curved stands, with camera flashes. */
      for (let j = 0; j < 9; j++)
        for (let i = -11; i <= 11; i++) {
          const x = i * 17 + (j % 2) * 8,
            y = 300 + j * 17 - x * x * 0.0035 * (1 + j * 0.04) * -1 - 40,
            h = noise(i * 13 + j * 71),
            fl = noise(Math.floor(t * 6 + h * 9) * 3.7 + i * 5 + j * 31) > 0.975;
          c.fillStyle = `rgba(190,210,255,${0.12 + 0.16 * h})`;
          c.beginPath();
          c.arc(x, y, 4, 0, TAU);
          c.fill();
          if (fl) dot(c, x, y, 26, '#FFFFFF', 1);
        }
      [-1, 1].forEach((q) =>
        steps(3).forEach((i) =>
          beam(
            c,
            q * 175,
            -30,
            q * (0.35 + i * 0.28 + 0.12 * Math.sin(t * 0.8 + i * 2 + q)),
            640,
            70,
            i % 2 ? '#FFE3A0' : '#BFD8FF',
            0.5,
          ),
        ),
      );
      /** The grass. */
      c.fillStyle = 'rgba(18,120,78,.55)';
      c.fill(path('M-200 440H200V620H-200Z'));
      line(c, 'M-200 440H200M0 440V620', 2, 'rgba(255,255,255,.5)');
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, 520, 96, 38, 0, 0, TAU);
      c.stroke();
      /** The cup, made of light. */
      const u = 0.75 + 0.25 * Math.sin(t * 2),
        cup =
          'M-112 52H112C110 190 74 270 22 288V352H62L78 412H-78L-62 352H-22V288C-74 270 -110 190 -112 52Z',
        han = 'M110 78C166 70 164 178 88 206M-110 78C-166 70 -164 178 -88 206';
      dot(c, 0, 180, 230, '#FFC94A', 0.75 * u);
      steps(18).forEach((i) =>
        beam(c, 0, 178, (i * TAU) / 18 + t * 0.09, 250, 12, i % 2 ? '#FFE08A' : '#FFC04A', 0.34),
      );
      const g = c.createLinearGradient(-112, 0, 112, 0);
      g.addColorStop(0, tintedAlpha('#FFC23F', 0.5));
      g.addColorStop(0.35, tintedAlpha('#FFF3C4', 0.6));
      g.addColorStop(0.6, tintedAlpha('#FFB52E', 0.35));
      g.addColorStop(1, tintedAlpha('#FFD76A', 0.6));
      c.save();
      c.fillStyle = g;
      c.fill(path(cup));
      c.lineCap = c.lineJoin = 'round';
      c.globalCompositeOperation = 'lighter';
      [
        [14, 0.16],
        [6, 0.4],
        [2.5, 1],
      ].forEach(([w, a]) => {
        line(c, cup, w, tintedAlpha('#FFE08A', a * u));
        line(c, han, w + 3, tintedAlpha('#FFE08A', a * u));
      });
      c.restore();
      /** Gold dust. */
      steps(46).forEach((i) => {
        const u = (t * (0.07 + noise(i) * 0.07) + noise(i + 5)) % 1;
        dot(
          c,
          (noise(i + 20) - 0.5) * 370 + Math.sin(t * 0.9 + i) * 12,
          -30 + u * 640,
          5 + noise(i + 2) * 7,
          i % 4 ? '#FFD76A' : '#FFFFFF',
          Math.sin(u * Math.PI) * (0.5 + 0.5 * Math.abs(Math.sin(t * 3 + i * 2))),
        );
      });
    },
  },
  // The three prints of #300 the newer ones do not replace, as calm as they were.
  PITCH: {
    draw(c: Ctx) {
      c.strokeStyle = tintedAlpha('#6EE7A8', 0.4);
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-200, 290);
      c.lineTo(200, 290);
      c.moveTo(62, 290);
      c.arc(0, 290, 62, 0, TAU);
      for (const [y, way] of [
        [36, 1],
        [548, -1],
      ]) {
        c.rect(-86, y, 172, way * 84);
        c.rect(-42, y, 84, way * 34);
        c.moveTo(-150, y);
        c.lineTo(150, y);
      }
      c.stroke();
    },
  },
  NET: {
    draw(c: Ctx) {
      c.strokeStyle = tintedAlpha('#C9D1E0', 0.3);
      c.lineWidth = 2;
      c.beginPath();
      for (let x = -800; x < 800; x += 30) {
        c.moveTo(x, -20);
        c.lineTo(x + 640, 620);
        c.moveTo(x, -20);
        c.lineTo(x - 640, 620);
      }
      c.stroke();
    },
  },
  CONFETTI: {
    draw(c: Ctx) {
      // Scattered by multiples that never line up: the same on every card.
      steps(70).forEach((i) => {
        c.save();
        c.translate(((i * 137) % 320) - 160, (i * 223) % 580);
        c.rotate(i * 0.82);
        c.fillStyle = tintedAlpha(['#FFD23F', '#D08CFF', '#8FB8FF', '#6EE7A8'][i % 4], 0.45);
        c.fillRect(-6, -3, i % 3 ? 10 : 14, i % 2 ? 9 : 6);
        c.restore();
      });
    },
  },
};
