import {
  steps,
  TAU,
  noise,
  alpha,
  mix,
  NAVY,
  WHITE,
  path,
  dot,
  beam,
  line,
  sides,
  hexa,
  HIVE,
  curve,
  shot,
} from './canvas';
import type { Ctx, EffectName, FrameArt, Palette, Point } from './types';

const WINDOW = [
  [0, 36],
  [112, 36],
  [146, 26],
  [158, 42],
  [158, 446],
  [130, 508],
  [54, 536],
  [0, 556],
];

/** A star bursting: points leaving the card's centre, with hollow sides. */
const RAYS = [
  [0, 104],
  [15, 26],
  [31, 96],
  [48, 30],
  [66, 62],
  [90, 88],
  [113, 60],
  [132, 30],
  [149, 92],
  [165, 28],
  [180, 92],
];

const ray = (deg: number, ex: number) => {
  const a = (deg * Math.PI) / 180,
    s = Math.sin(a),
    k = Math.cos(a),
    r = Math.min(s > 0.001 ? 176 / s : 1e9, Math.abs(k) > 0.001 ? 288 / Math.abs(k) : 1e9);
  return [s * (r + ex), 290 - k * (r + ex)];
};

const BURST = (() => {
  const a: Point[] = [];
  RAYS.forEach(([d, l], i) => {
    const tip = ray(d, l);
    tip[0] = Math.min(tip[0], 268);
    if (!i) {
      a.push([0, tip[1]]);
      return;
    }
    const v = ray((RAYS[i - 1][0] + d) / 2, 3),
      pd = RAYS[i - 1][0];
    a.push([...ray(pd + (d - pd) * 0.22, 9), ...v]);
    a.push([...ray(d - (d - pd) * 0.22, 9), d === 180 ? 0 : tip[0], tip[1]]);
  });
  return curve(a);
})();

/** Flat tongues of fire, in three layers. */
function flames(c: Ctx, t: number, p: Palette) {
  const cols = [p[1 % p.length], p[0], mix(p[0], '#FFE27A', 0.6)];
  cols.forEach((col, l) => {
    c.fillStyle = alpha(col, [0.75, 0.85, 0.9][l]);
    const k = 1 - l * 0.27,
      tongue = (x: number, y: number, w: number, h: number, lean: number) => {
        c.beginPath();
        c.moveTo(x - w, y);
        c.bezierCurveTo(
          x - w * 1.1,
          y - h * 0.45,
          x + lean - w * 0.1,
          y - h * 0.5,
          x + lean,
          y - h,
        );
        c.bezierCurveTo(x + lean + w * 0.5, y - h * 0.55, x + w * 1.2, y - h * 0.4, x + w, y);
        c.fill();
      };
    for (let i = -5; i <= 5; i++) {
      const h =
        (78 +
          Math.abs(i) * 13 +
          26 * Math.sin(t * 5.2 + i * 2.1 + l) +
          12 * Math.sin(t * 9.3 + i * 4)) *
        k;
      tongue(i * 37, 36, 27 * (1 - l * 0.12), h + 18, Math.sin(t * 3.1 + i * 1.7) * 13);
    }
    [1, -1].forEach((s) =>
      steps(6).forEach((i) => {
        const y = 150 + i * 62,
          h = (96 + 24 * Math.sin(t * 4.6 + i * 1.9 + s + l)) * k;
        tongue(
          s * (172 - l * 3),
          y,
          (24 - i) * (1 - l * 0.15),
          h,
          s * (30 - i * 2.6 + 7 * Math.sin(t * 3.7 + i * 2)) * k,
        );
      }),
    );
  });
}

/** A ringed planet on a slow orbit. */
function planet(c: Ctx, t: number, p: Palette, front: boolean) {
  const a = t * 0.32,
    z = Math.sin(a);
  if (z > 0 !== front) return;
  const x = Math.cos(a) * 226,
    y = 96 + z * 40,
    r = 15 + z * 4,
    col = p[p.length - 1];
  if (front && Math.abs(x) < 150) c.globalAlpha = Math.max(0, (Math.abs(x) - 90) / 60);
  dot(c, x, y, r * 3, col, 0.6);
  const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, 1, x, y, r);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.4, col);
  g.addColorStop(1, mix(p[1 % p.length], NAVY, 0.5));
  c.lineWidth = 3;
  c.strokeStyle = mix(col, WHITE, 0.4);
  c.beginPath();
  c.ellipse(x, y, r * 1.9, r * 0.5, -0.35, Math.PI, TAU);
  c.stroke();
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(x, y, r * 1.9, r * 0.5, -0.35, 0, Math.PI);
  c.stroke();
  c.globalAlpha = 1;
}

/** Three rings of light, behind the card then in front of it. */
function orbit(c: Ctx, t: number, p: Palette, front: boolean) {
  [
    [238, 44, 250, -0.16, 0.9],
    [226, 36, 420, 0.14, -0.7],
    [190, 30, 18, 0.1, 1.2],
  ].forEach(([rx, ry, y, tilt, v], i) => {
    const col = p[i % p.length];
    for (let k = 0; k < 46; k++) {
      const a = t * v + i * 2 - Math.sign(v) * k * 0.045,
        s = Math.sin(a);
      if (s > 0 !== front) continue;
      const x = Math.cos(a) * rx,
        z = s * ry;
      dot(
        c,
        x * Math.cos(tilt) - z * Math.sin(tilt),
        y + x * Math.sin(tilt) + z * Math.cos(tilt),
        k ? 9 - k * 0.15 : 20,
        k < 3 ? mix(col, WHITE, 0.5) : col,
        k ? 0.6 * (1 - k / 46) : 1,
      );
    }
  });
}

const SHAPED: Record<string, FrameArt> = {
  // Where every card starts (#325): a flat sheet with a thin edge, so each piece to unlock is a
  // step up from it.
  CLASSIC: {
    fx: 'none',
    pal: ['#A7B0C6', '#4B546E'],
    calm: 1,
    sheen: 0,
    plain: 1,
    in: [
      [0, 2],
      [172, 2],
      [172, 576],
      [0, 576],
    ],
    r: 14,
    o: [
      [0, -8],
      [182, -8],
      [182, 586],
      [0, 586],
    ],
  },
  // "La Classique", the card everyone had before #325.
  ORIGINAL: {
    fx: 'none',
    pal: ['#FFD23F', '#4A63C8'],
    in: [
      [0, 22],
      [156, 22],
      [156, 558],
      [0, 558],
    ],
    r: 26,
    o: [
      [0, -8],
      [182, -8],
      [182, 586],
      [0, 586],
    ],
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, () => {
        c.fillStyle = alpha(p[0], 0.5);
        c.fill(path('M110 -8H182V70Z'));
        c.fill(path('M182 520V586H120Z'));
        c.fillStyle = alpha(p[0], 0.25);
        c.fill(path('M88 -8H102L182 84V100Z'));
      });
    },
  },
  VINTAGE: {
    pal: ['#E8D5A3', '#8A6536'],
    fx: 'film',
    sheen: 0.22,
    calm: 1,
    in: [
      [0, 30],
      [112, 30],
      [130, 48],
      [150, 48],
      [150, 500],
      [110, 536],
      [0, 560],
    ],
    r: 0,
    o: curve([
      [0, -34],
      [46, -32, 62, -6],
      [138, -6],
      [142, 28, 182, 30],
      [182, 470],
      [176, 508, 138, 516],
      [128, 566, 60, 570],
      [26, 574, 0, 606],
    ]),
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      c.fillStyle = '#E9DBB6';
      c.fillRect(-200, -60, 400, 700);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(96,62,24,${noise(i) * 0.13})`;
        c.fillRect(
          (noise(i + 3) - 0.5) * 390,
          -50 + noise(i + 7) * 670,
          1 + noise(i) * 3,
          1 + noise(i + 1) * 2,
        );
      }
      const v = c.createRadialGradient(0, 280, 170, 0, 280, 370);
      v.addColorStop(0, 'rgba(110,70,26,0)');
      v.addColorStop(1, 'rgba(110,70,26,.6)');
      c.fillStyle = v;
      c.fillRect(-200, -60, 400, 700);
      sides(c, () => {
        line(c, 'M171 44V462M158 52V470', 1.6, '#7A5526');
        steps(13).forEach((i) => {
          const y = 86 + i * 30;
          c.fillStyle = '#7A5526';
          c.fill(path(`M164.500 ${y - 9}Q171 ${y} 164.500 ${y + 9}Q158 ${y} 164.500 ${y - 9}Z`));
        });
        line(c, 'M0 548Q60 548 124 512', 1.6, '#7A5526');
        line(c, 'M66 6H132', 1.6, '#7A5526');
      });
    },
  },
  TROPHY: {
    reach: 242,
    fx: 'shine',
    pal: ['#FFD23F', '#F09A1E'],
    in: WINDOW,
    o: [
      [0, -8],
      [116, -8],
      [142, -24],
      [194, -24],
      [194, 36],
      [180, 62],
      [180, 440],
      [148, 520],
      [58, 560],
      [0, 590],
    ],
    over(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, () => {
        line(c, 'M194 22H222Q242 22 242 44V112Q242 148 212 162L181 178', 7, g);
        line(c, 'M194 40H216Q226 40 226 52V108Q226 134 206 144L181 157', 2, alpha(p[0], 0.55));
      });
    },
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, () =>
        steps(8).forEach((i) => {
          c.fillStyle = alpha(p[0], 0.22 + 0.07 * i);
          c.fill(
            path(`M161 ${470 - i * 46}L180 ${452 - i * 46}V${470 - i * 46}L161 ${488 - i * 46}Z`),
          );
        }),
      );
    },
  },
  BLAZE: {
    fx: 'fire',
    pal: ['#FF8A2E', '#F02D1E'],
    in: WINDOW,
    r: 0,
    o: curve([
      [0, 4],
      [40, 12, 58, 6],
      [94, -14, 88, -62],
      [126, -38, 122, -2],
      [166, -36, 156, -122],
      [206, -74, 192, -8],
      [212, -28, 212, -66],
      [238, 16, 196, 112],
      [188, 152],
      [208, 144, 220, 100],
      [232, 196, 188, 262],
      [184, 296],
      [200, 290, 212, 250],
      [222, 346, 190, 418],
      [214, 500, 128, 548],
      [56, 572, 0, 608],
    ]),
    back: flames,
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, () =>
        steps(6).forEach((i) => {
          const y = 548 - i * 88;
          c.fillStyle = alpha(p[0], 0.5 - 0.05 * i);
          c.beginPath();
          c.moveTo(156, y);
          c.bezierCurveTo(190, y - 30, 166, y - 56, 188, y - 104);
          c.bezierCurveTo(206, y - 50, 190, y - 14, 170, y + 16);
          c.fill();
        }),
      );
    },
  },
  HIVE: {
    fx: 'hex',
    pal: ['#4FE0D0', '#2389D8'],
    in: WINDOW,
    o: [
      [0, -12],
      [112, -12],
      [176, 22],
      [192, 54],
      [192, 222],
      [176, 246],
      [176, 326],
      [192, 350],
      [192, 478],
      [124, 540],
      [0, 592],
    ],
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      HIVE.forEach(([x, y]) => line(c, hexa(x, y, 24), 1.4, alpha(p[0], 0.5)));
    },
    glow(c: Ctx, t: number, p: Palette) {
      HIVE.forEach(([x, y], i) => {
        const k = Math.pow(Math.max(0, Math.sin(t * 0.9 + noise(i) * TAU)), 6);
        if (k > 0.05) {
          c.fillStyle = alpha(p[i % p.length], k * 0.65);
          c.fill(path(hexa(x, y, 23)));
        }
      });
    },
  },
  MATCH_NIGHT: {
    reach: 238,
    fx: 'spots',
    pal: ['#6FB4FF', '#5A6BFF'],
    in: WINDOW,
    board: 1,
    o: curve([
      [0, 12],
      [110, 10, 194, -34],
      [194, 70],
      [204, 120],
      [204, 470],
      [196, 545, 110, 566],
      [60, 580, 0, 580],
    ]),
    back(c: Ctx, t: number, p: Palette) {
      sides(c, (_, s) => {
        c.lineCap = 'round';
        line(c, 'M222 570V-50', 5, mix(p[1 % p.length], NAVY, 0.2));
        line(c, 'M236 570V-50', 5, mix(p[1 % p.length], NAVY, 0.2));
        steps(13).forEach((i) =>
          line(
            c,
            `M222 ${560 - i * 46}L236 ${537 - i * 46}L222 ${514 - i * 46}`,
            2,
            alpha(p[0], 0.7),
          ),
        );
        const u = s > 0 ? t : t + 1.3;
        c.save();
        c.translate(218, -84);
        c.rotate(0.16);
        c.fillStyle = mix(NAVY, p[1 % p.length], 0.45);
        c.beginPath();
        c.roundRect(-48, -32, 96, 64, 9);
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = p[0];
        c.stroke();
        steps(8).forEach((i) => {
          const x = -33 + (i % 4) * 22,
            y = -14 + ((i / 4) | 0) * 28;
          c.fillStyle = '#fff';
          c.beginPath();
          c.arc(x, y, 8, 0, TAU);
          c.fill();
          dot(c, x, y, 26, p[0], 0.6 + 0.15 * Math.sin(u * 7 + i));
        });
        c.restore();
      });
    },
    front(c: Ctx, t: number, p: Palette) {
      sides(c, (_, s) => {
        beam(c, 205, -70, 0.52 + 0.05 * Math.sin(t * 0.7 + s), 430, 80, mix(p[0], WHITE, 0.5), 0.5);
      });
    },
    glow(c: Ctx, t: number, p: Palette) {
      sides(c, (_, s) => {
        for (let j = 0; j < 30; j++)
          for (let i = 0; i < 3; i++) {
            const w = Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 - j * 0.34 + (s < 0 ? 1 : 0)), 4),
              f = noise(Math.floor(t * 5) * 7.3 + j * 3.1 + i * 17 + s) > 0.985;
            c.fillStyle = f ? '#fff' : alpha(p[(i + j) % p.length], 0.28 + 0.72 * w);
            c.beginPath();
            c.roundRect(162 + i * 13, 46 + j * 16 - i * 5, 10, 10, 3);
            c.fill();
          }
      });
    },
  },
  TOP_CORNER: {
    fx: 'impact',
    pal: ['#E4FF9A', '#5BD84A'],
    in: [
      [0, 24],
      [154, 24],
      [154, 556],
      [0, 556],
    ],
    o: [
      [0, -12],
      [184, -12],
      [184, 584],
      [0, 584],
    ],
    post: 1,
    back(c: Ctx, t: number, p: Palette) {
      const { T, x: hx, y: hy } = shot(t),
        A = Math.exp(-T * 1.35),
        pt = (s: number, i: number, j: number) => {
          const u = j / 6,
            y = -10 + i * 21 + u * 18,
            d = Math.hypot(s * 200 - hx, y - hy),
            g = Math.exp((-d * d) / 16000),
            o =
              g * A * 34 * Math.sin(u * Math.PI * 0.9) * (0.55 + 0.45 * Math.cos(T * 16)) +
              A * 5 * Math.sin(d * 0.05 - T * 15) * u;
          return [s * (182 + u * 52 + o), y + o * 0.2, g];
        };
      c.lineWidth = 1.6;
      [1, -1].forEach((s) => {
        for (let i = 0; i < 29; i++)
          for (let j = 0; j < 6; j++) {
            const a = pt(s, i, j),
              b = pt(s, i, j + 1),
              d = pt(s, Math.min(28, i + 1), j),
              l = a[2] * A;
            c.strokeStyle = alpha(mix(p[0], WHITE, Math.min(1, l * 1.4)), 0.42 + 0.58 * l);
            c.beginPath();
            c.moveTo(d[0], d[1]);
            c.lineTo(a[0], a[1]);
            c.lineTo(b[0], b[1]);
            c.stroke();
          }
      });
    },
    glow(c: Ctx, t: number, p: Palette) {
      const { T, x, y } = shot(t);
      dot(c, x, y, 110 + T * 80, p[0], Math.max(0, 1 - T * 1.2));
      dot(c, x, y, 50, '#FFFFFF', Math.max(0, 1 - T * 2.5));
    },
  },
  FLIGHT: {
    reach: 254,
    fx: 'plume',
    pal: ['#B9FFE2', '#2CCB9E'],
    in: WINDOW,
    o: [
      [0, -40],
      [52, -6],
      [132, -10],
      [178, -40],
      [188, 24],
      [180, 70],
      [180, 440],
      [132, 526],
      [0, 602],
    ],
    back(c: Ctx, t: number, p: Palette) {
      sides(c, () =>
        steps(5).forEach((i) => {
          const d = Math.sin(t * 1.6 - i * 0.45) * 5,
            y = 84 + i * 40,
            x = 254 - i * 12;
          const g = c.createLinearGradient(176, 0, x, 0);
          g.addColorStop(0, alpha(p[p.length > 1 ? 1 : 0], 0.95));
          g.addColorStop(1, alpha(mix(p[0], WHITE, 0.45), 1));
          c.globalAlpha = 1 - i * 0.14;
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(176, y + 26);
          c.lineTo(x, y - 62 + d);
          c.lineTo(x - 4, y - 16 + d);
          c.lineTo(176, y + 62);
          c.fill();
          c.globalAlpha = 1;
        }),
      );
    },
    glow(c: Ctx, t: number, p: Palette) {
      sides(c, () =>
        steps(4).forEach((i) => {
          const l = (t * 0.3 + i / 4) % 1,
            y = 500 - l * 430;
          c.lineCap = 'round';
          line(
            c,
            `M160 ${y + 9}L169 ${y}L178 ${y + 9}`,
            3,
            alpha(mix(p[0], WHITE, 0.5), Math.sin(l * Math.PI)),
          );
        }),
      );
    },
  },
  WALL: {
    fx: 'shield',
    pal: ['#A98BFF', '#5B6BFF'],
    in: WINDOW,
    o: [
      [0, -4],
      [132, -4],
      [132, -28],
      [198, -28],
      [198, 120],
      [182, 134],
      [182, 254],
      [198, 268],
      [198, 388],
      [182, 402],
      [182, 470],
      [140, 544],
      [0, 588],
    ],
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, () => steps(8).forEach((i) => line(c, `M150 ${34 + i * 61}H204`, 5, NAVY)));
    },
    glow(c: Ctx, t: number, p: Palette) {
      sides(c, (_, s) =>
        steps(8).forEach((i) => {
          const k = Math.pow(Math.max(0, Math.sin(t * 1.5 - i * 0.6)), 5);
          c.fillStyle = alpha(p[0], 0.1 + k * 0.7);
          c.fillRect(150, 38 + i * 61, 54, 53);
        }),
      );
    },
  },
  SUPERNOVA: {
    fx: 'galaxy',
    myth: 1,
    pal: ['#FF7AD9', '#8A5BFF', '#FFC64A'],
    in: WINDOW,
    r: 0,
    o: BURST,
    back(c: Ctx, t: number, p: Palette) {
      planet(c, t, p, false);
      orbit(c, t, p, false);
    },
    front(c: Ctx, t: number, p: Palette) {
      orbit(c, t, p, true);
      planet(c, t, p, true);
      [
        [0, -4],
        [2, 1],
        [2, -1],
        [5, 1],
        [5, -1],
        [8, 1],
        [8, -1],
        [10, 1],
      ].forEach(([i, s], j) => {
        const q = ray(RAYS[i][0], RAYS[i][1] - 6),
          k = Math.pow(Math.max(0, Math.sin(t * 1.8 + j * 1.9)), 4);
        dot(c, (s < 0 ? -1 : 1) * Math.min(q[0], 262), q[1], 34 * k + 4, '#FFFFFF', k);
      });
    },
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, () =>
        RAYS.forEach(([d, l], i) => {
          if (l < 50) return;
          const a = ray(d, l),
            b = ray(d, -30),
            e = ray(d + 9, -14);
          c.fillStyle = alpha(mix(p[i % p.length], WHITE, 0.25), 0.6);
          c.beginPath();
          c.moveTo(Math.min(a[0], 268), a[1]);
          c.lineTo(b[0], b[1]);
          c.lineTo(e[0], e[1]);
          c.fill();
        }),
      );
    },
  },
  NUMBER_TEN: {
    keep: 1,
    fx: 'genie',
    myth: 1,
    pal: ['#7FDCFF', '#3F5BFF', '#FFD76A'],
    in: [
      [0, 34],
      [104, 34],
      [146, 26],
      [156, 40],
      [156, 536],
      [140, 552],
      [0, 552],
    ],
    num: '10',
    r: 0,
    o: curve([
      [0, 8],
      [30, -6, 44, -50],
      [60, -58],
      [110, -46, 154, -36],
      [206, -18, 264, 86],
      [214, 140],
      [190, 108],
      [184, 330, 194, 566],
      [100, 584, 0, 584],
    ]),
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, (_, s) => {
        c.fillStyle = alpha(p[p.length - 1], 0.9);
        c.fill(path('M253 66L270 90L214 146L198 120Z'));
        c.fillStyle = alpha(p[0], 0.55);
        c.fill(path('M238 42L246 55L192 110L188 92Z'));
        c.fillStyle = alpha(WHITE, 0.25);
        c.fill(path('M44 -60L62 -60Q50 4 0 30V10Q32 -6 44 -60Z'));
        steps(2).forEach((i) => line(c, `M${166 + i * 11} 112V572`, 4, alpha(p[0], 0.6)));
        c.fillStyle = alpha(p[p.length - 1], 0.8);
        c.fillRect(0, 566, 200, 7);
      });
    },
    front() {},
  },
  TIMELESS: {
    myth: 1,
    pal: ['#F2C877', '#8E4F22', '#FFF1CF'],
    fx: 'laurel',
    cy: -4,
    in: [
      [0, 34],
      [100, 34],
      [138, 44],
      [156, 78],
      [156, 500],
      [138, 536],
      [100, 550],
      [0, 552],
    ],
    r: 0,
    o: curve([
      [0, -88],
      [34, -88],
      [34, -62],
      [16, -62],
      [16, -30],
      [120, -28, 172, 8],
      [208, 40, 210, 110],
      [216, 290, 208, 480],
      [200, 548, 150, 572],
      [80, 594, 0, 594],
    ]),
    over(c: Ctx, g: CanvasGradient, p: Palette) {
      sides(c, () => {
        c.save();
        c.translate(196, 4);
        c.rotate(0.75);
        c.fillStyle = g;
        c.beginPath();
        c.roundRect(-16, -34, 32, 20, 6);
        c.fill();
        c.fillStyle = mix(p[1 % p.length], NAVY, 0.3);
        c.fillRect(-7, -18, 14, 22);
        c.restore();
      });
    },
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      for (let i = 0; i < 90; i++) {
        const gg = i * 4,
          s = gg > 180 ? -1 : 1,
          d = gg > 180 ? 360 - gg : gg,
          a = ray(d, i % 5 ? 8 : -6),
          b = ray(d, 22);
        line(
          c,
          `M${s * a[0]} ${a[1]}L${s * b[0]} ${b[1]}`,
          i % 5 ? 2 : 4.5,
          alpha(p[0], i % 5 ? 0.5 : 0.95),
        );
      }
    },
    glow(c: Ctx, t: number, p: Palette) {
      const h = (t * 22) % 360;
      for (let i = 0; i < 20; i++) {
        const g = (h - i * 3 + 360) % 360,
          s = g > 180 ? -1 : 1,
          q = ray(g > 180 ? 360 - g : g, 6);
        dot(c, s * q[0], q[1], 34, p[0], (1 - i / 20) * 0.45);
      }
    },
  },
  UNBEATEN: {
    myth: 1,
    pal: ['#4DFFB8', '#0FA39A', '#E9FFF6'],
    fx: 'caustic',
    cy: -14,
    in: WINDOW,
    r: 0,
    o: [
      [0, -66],
      [86, -52],
      [160, -22],
      [214, 46],
      [232, 130],
      [206, 236],
      [206, 366],
      [222, 440],
      [186, 512],
      [112, 568],
      [0, 644],
    ],
    deco(c: Ctx, g: CanvasGradient, p: Palette) {
      const o = SHAPED.UNBEATEN.o,
        n = [
          [0, 30],
          [70, 30],
          [130, 30],
          [158, 60],
          [158, 130],
          [158, 236],
          [158, 366],
          [158, 440],
          [134, 500],
          [60, 530],
          [0, 556],
        ];
      sides(c, () =>
        o.forEach((a, i) => {
          if (!i) return;
          const b = o[i - 1],
            x = n[i - 1],
            y = n[i],
            m = [
              ((a[0] + b[0]) / 2) * 0.5 + ((x[0] + y[0]) / 2) * 0.5,
              ((a[1] + b[1]) / 2) * 0.5 + ((x[1] + y[1]) / 2) * 0.5,
            ];
          [
            { u: b, v: a, k: 0.62 },
            { u: a, v: y, k: 0.12 },
            { u: y, v: x, k: 0.4 },
            { u: x, v: b, k: 0.02 },
          ].forEach(({ u, v, k }, j) => {
            c.fillStyle =
              j === 3
                ? alpha(NAVY, 0.55)
                : alpha(mix(p[(i + j) % p.length], WHITE, 0.2), k * (0.6 + 0.4 * noise(i * 3 + j)));
            c.beginPath();
            c.moveTo(u[0], u[1]);
            c.lineTo(v[0], v[1]);
            c.lineTo(m[0], m[1]);
            c.fill();
          });
          [a, b, x, y].forEach((u) => line(c, `M${u}L${m}`, 1.2, alpha(WHITE, 0.45)));
        }),
      );
    },
    glow(c: Ctx, t: number, p: Palette) {
      const o = SHAPED.UNBEATEN.o;
      sides(c, (_, s) =>
        o.forEach((a, i) => {
          const k = Math.pow(Math.max(0, Math.sin(t * 1.3 + i * 1.7 + s)), 6);
          dot(c, a[0] * 0.9, 290 + (a[1] - 290) * 0.93, 80, mix(p[0], WHITE, 0.5), k * 0.8);
        }),
      );
    },
  },
};

/** The frames of #300: the plain card in the metal of a badge level. */
const metal = (pal: Palette, fx: EffectName): FrameArt => ({ ...SHAPED.ORIGINAL, pal, fx });

export const FRAMES: Record<string, FrameArt> = {
  ...SHAPED,
  BRONZE: metal(['#E0A070', '#8A5527'], 'halo'),
  SILVER: metal(['#D5DCE8', '#8390A8'], 'halo'),
  GOLD: metal(['#FFD23F', '#C48E00'], 'shine'),
  PLATINUM: metal(['#A8E6F0', '#5FA9BA'], 'shine'),
  DIAMOND: metal(['#8FB8FF', '#4F7FE8'], 'frost'),
  LEGEND: metal(['#D08CFF', '#8A48C9', '#FFD23F'], 'stars'),
};
