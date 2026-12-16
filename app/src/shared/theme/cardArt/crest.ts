import { DISPLAY, dot, HOLO, holoGradient, line, mix, NAVY, path, steps, WHITE } from './canvas';
import { STARTER, STARTER_CREST, starterIcon } from './starters';
import type { Ctx, FrameArt, Palette } from './types';

/**
 * The badge the card's title comes from (#307): its family and the level reached. A title open to
 * everyone has none: its family is `STARTER`, and `code` says which one it is (#325).
 */
export type CrestBadge = { family: string; tier: string | null; code?: string | null };

/** What a card's title gives its crest; null without a title. */
export function crestOf(title: {
  title?: string | null;
  family?: string | null;
  tier?: string | null;
  code?: string | null;
}): CrestBadge | null {
  if (!title.title?.trim()) return null;
  return title.family
    ? { family: title.family, tier: title.tier ?? null }
    : { family: STARTER, tier: null, code: title.code ?? null };
}

/** The metal of each level, light to dark. */
const METALS: Record<string, string[]> = {
  BRONZE: ['#F2C49A', '#D08A4E', '#8A5527'],
  SILVER: ['#FFFFFF', '#C9D1E0', '#8390A8'],
  GOLD: ['#FFF0A8', '#FFD23F', '#C48E00'],
  PLATINUM: ['#F0FEFF', '#A8E6F0', '#5FA9BA'],
  DIAMOND: ['#F1F6FF', '#8FB8FF', '#4F7FE8'],
  LEGEND: ['#FBE6FF', '#D08CFF', '#8A48C9'],
  MYTHIC: ['#FFFFFF', '#B9A2FF', '#FF9AD5'],
};

/** The crest of each badge family: its outline and its icon. */
const FAMILIES: Record<string, { e: string; i: string }> = {
  PROGRESSION: {
    e: 'M50 0 L95 32 V108 L50 88 L5 108 V32 Z',
    i: 'M16 7h6v6M22 7l-8.5 8.5-5-5L2 17',
  },
  REGULARITY: {
    e: 'M30 2 H70 L97 29 V83 L70 110 H30 L3 83 V29 Z',
    i: 'M8 2v4M16 2v4M3 10h18M9 16l2 2 4-4M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  },
  PERFORMANCE: {
    e: 'M50 0 C60 18 95 26 95 62 C95 90 74 105 50 111 C26 105 5 90 5 62 C5 42 18 38 20 14 C34 24 44 18 50 0 Z',
    i: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12M12 11.5v1',
  },
  RECOGNITION: {
    e: 'M50 6 C62 17 80 16 95 10 V54 C95 82 74 99 50 110 C26 99 5 82 5 54 V10 C20 16 38 17 50 6 Z',
    i: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.7 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2C16.1 18.7 17 20.2 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z',
  },
  COLLECTIVE: {
    e: 'M50 0 L97 27 V84 L50 111 L3 84 V27 Z',
    i: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  },
  SECRET: {
    e: 'M50 0 C72 20 97 30 97 56 C97 82 72 92 50 111 C28 92 3 82 3 56 C3 30 28 20 50 0 Z',
    i: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  },
};

const TIERS = Object.keys(METALS);

const BLADES = [
  [45, 78],
  [90, 66],
  [135, 76],
  [180, 68],
  [225, 76],
  [270, 66],
  [315, 78],
];

const shaded = (h: string) => mix(h, '#4A3FB0', 0.36);

/** The fourth official's board, on the frame "Soir de match" when no crest hides it. */
function stoppageTime(c: Ctx, p: Palette, t: number) {
  c.save();
  c.translate(0, 6);
  c.shadowColor = p[0];
  c.shadowBlur = 14;
  c.fillStyle = '#070B1E';
  c.beginPath();
  c.roundRect(-66, -34, 132, 52, 9);
  c.fill();
  c.shadowBlur = 0;
  c.lineWidth = 3.5;
  c.strokeStyle = mix(p[0], WHITE, 0.3);
  c.stroke();
  c.textAlign = 'center';
  c.font = `34px ${DISPLAY}`;
  c.fillStyle = mix(p[0], WHITE, 0.65);
  c.fillText(`90+${4 + (Math.floor(t / 3) % 3)}`, -4, 4);
  if (t % 1 < 0.6) dot(c, 52, -20, 14, p[0], 1);
  c.restore();
}

/** The player's shirt number, on the frame "Le Numéro 10" when no crest hides it. */
function number(c: Ctx, shirtNumber: number, p: Palette, y: number) {
  c.save();
  c.textAlign = 'center';
  c.font = `62px ${DISPLAY}`;
  c.shadowColor = p[0];
  c.shadowBlur = 16;
  c.lineJoin = 'round';
  c.lineWidth = 8;
  c.strokeStyle = mix(p[1], NAVY, 0.7);
  c.strokeText(String(shirtNumber), 0, y + 12);
  c.shadowBlur = 0;
  c.fillStyle = mix(p[0], WHITE, 0.85);
  c.fillText(String(shirtNumber), 0, y + 12);
  c.restore();
}

/** The crest, forged in the frame: its base takes the card's colours, a thin edge the metal of the level. */
export function crest(
  c: Ctx,
  F: FrameArt,
  badge: CrestBadge | null,
  shirtNumber: number,
  p: Palette,
  y: number,
  t: number,
  lv: boolean,
) {
  if (!badge) {
    if (F.board) stoppageTime(c, p, t);
    else if (F.num) number(c, shirtNumber, p, y);
    return;
  }
  const E =
      badge.family === STARTER
        ? { e: STARTER_CREST, i: starterIcon(badge.code) }
        : (FAMILIES[badge.family] ?? FAMILIES.SECRET),
    // A badge without levels wears the card's own metal.
    R = badge.tier && METALS[badge.tier],
    n = TIERS.indexOf(badge.tier ?? ''),
    my = badge.tier === 'MYTHIC',
    L = badge.tier === 'LEGEND',
    e = path(E.e),
    k = my ? 1 : L ? 0.86 : 0.8,
    last = p[p.length - 1],
    hi = mix(p[0], WHITE, 0.72),
    deep = mix(p[1 % p.length], NAVY, 0.62);
  const at = (z: number, f: () => void) => {
    c.save();
    c.translate(50, 56);
    c.scale(z, z);
    c.translate(-50, -56);
    f();
    c.restore();
  };
  c.save();
  c.translate(0, y);
  c.scale(k, k);
  c.lineJoin = c.lineCap = 'round';
  dot(c, 0, 0, my ? 104 : 84, p[0], lv ? (my ? 0.5 : 0.34) : 0.2);
  if (my)
    BLADES.forEach(([a, l], i) => {
      const h = HOLO[i % 5],
        q = path(`M-17 -28L0 ${-l - 8}L17 -28Z`);
      c.save();
      c.rotate((a * Math.PI) / 180);
      c.fillStyle = h;
      c.fill(q);
      c.fillStyle = shaded(h);
      c.fill(path(`M0 -28L0 ${-l - 8}L17 -28Z`));
      line(c, q, 2, '#0B1230');
      c.restore();
    });
  c.translate(-50, -56);
  const body = c.createLinearGradient(0, -6, 100, 118);
  body.addColorStop(0, hi);
  body.addColorStop(0.3, p[0]);
  body.addColorStop(0.55, p[1 % p.length]);
  body.addColorStop(0.72, mix(p[0], WHITE, 0.4));
  body.addColorStop(1, last);
  // Wings, with the facets of the frame.
  if (n >= 3 && !my)
    [0, 1].forEach((s) => {
      c.save();
      c.translate(s ? 95 : 5, 60);
      c.scale(s ? -1 : 1, 1);
      if (lv && n >= 5) c.rotate(0.04 * Math.sin(t * 1.4));
      steps(Math.min(4, n - 1)).forEach((i) => {
        const l = 30 - i * 4.5,
          w = path(
            `M4 ${i * 10 - 18} L${-l} ${i * 10 - 36} L${-l + 9} ${i * 10 - 15} L4 ${i * 10 - 5} Z`,
          ),
          g = c.createLinearGradient(-l, 0, 6, 0);
        g.addColorStop(0, hi);
        g.addColorStop(1, mix(p[1 % p.length], p[0], 0.35));
        c.fillStyle = g;
        c.fill(w);
        line(c, w, 1.6, deep);
      });
      c.restore();
    });
  at(1.1, () => {
    c.save();
    c.shadowColor = 'rgba(3,5,16,.65)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 4;
    c.fillStyle = body;
    c.fill(e);
    c.restore();
    line(c, e, 1.6, hi);
  });
  at(0.92, () => {
    c.fillStyle = deep;
    c.fill(e);
  });
  at(0.87, () => {
    const m = c.createLinearGradient(0, 0, 100, 110);
    (my ? [hi, mix(HOLO[2], p[0], 0.35), hi] : L || !R ? [hi, p[0], hi] : R).forEach((x, i) =>
      m.addColorStop(i / 2, x),
    );
    if (my) {
      line(c, e, 11, holoGradient(c, 0, 0, 100, 110, t));
      line(c, e, 1.5, 'rgba(255,255,255,.85)');
    } else line(c, e, 5, m);
  });
  at(0.83, () => {
    const g = c.createLinearGradient(0, 0, 0, 110);
    g.addColorStop(0, mix(NAVY, p[0], my ? 0.5 : 0.4));
    g.addColorStop(1, mix(NAVY, p[1 % p.length], 0.16));
    c.fillStyle = g;
    c.fill(e);
    c.clip(e);
    if (my) {
      const z = c.createLinearGradient(0, 0, 80, 110);
      z.addColorStop(0, '#5A3AD0');
      z.addColorStop(0.5, '#1B1559');
      z.addColorStop(1, '#0A0E30');
      c.fillStyle = z;
      c.fillRect(-10, -10, 120, 130);
    }
    c.fillStyle = 'rgba(5,9,25,.26)';
    c.fillRect(50, -10, 70, 130);
    c.fillStyle = 'rgba(255,255,255,.07)';
    c.fillRect(-10, -10, 60, 130);
  });
  c.save();
  c.translate(50, 57);
  c.scale(1.55, 1.55);
  c.translate(-12, -12);
  c.shadowColor = p[0];
  c.shadowBlur = my ? 12 : 6;
  line(c, path(E.i), my ? 2.5 : 2.2, my ? '#FFFFFF' : mix(p[0], WHITE, 0.82));
  c.restore();
  if (n >= 4 && !my)
    [
      [0, 58],
      [100, 58],
    ].forEach(([x, yy]) => {
      const g = path(`M${x} ${yy - 9}L${x + 6} ${yy}L${x} ${yy + 9}L${x - 6} ${yy}Z`);
      c.fillStyle = hi;
      c.fill(g);
      line(c, g, 1.4, deep);
    });
  // Stars engraved in the same metal.
  if (L || my)
    (L
      ? [
          [-27, -13, 10, -0.3],
          [27, -13, 10, 0.3],
          [0, -23, 14, 0],
        ]
      : [
          [-32, -12, 12.5, -0.3],
          [32, -12, 12.5, 0.3],
          [0, -25, 18.5, 0],
        ]
    ).forEach(([x, yy, r, a], i) => {
      dot(c, 50 + x, yy, r * 2.2, p[0], 0.6 + (lv ? 0.2 * Math.sin(t * 1.8 + i) : 0));
      c.save();
      c.translate(50 + x, yy);
      c.rotate(a);
      const q = steps(10).map((i) => {
        const g = (i * Math.PI) / 5 - Math.PI / 2,
          z = i % 2 ? r * 0.46 : r;
        return [Math.cos(g) * z, Math.sin(g) * z];
      });
      c.beginPath();
      q.forEach((v) => c.lineTo(v[0], v[1]));
      c.closePath();
      c.lineWidth = 2.6;
      c.strokeStyle = deep;
      c.stroke();
      c.fillStyle = my ? '#FFFFFF' : mix(p[0], WHITE, 0.65);
      c.fill();
      c.fillStyle = my ? HOLO[i] : mix(p[0], WHITE, 0.15);
      steps(5).forEach((i) => {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(q[i * 2][0], q[i * 2][1]);
        c.lineTo(q[i * 2 + 1][0], q[i * 2 + 1][1]);
        c.fill();
      });
      c.restore();
    });
  c.restore();
}
