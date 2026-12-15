import { contrastRatio, palette, toRgbChannels, type ColorToken } from '@/shared/theme/palette';

import {
  ACCENTS,
  BACKGROUNDS,
  cardSkin,
  DEFAULT_SKIN,
  FRAMES,
  rayAngles,
  sparks,
} from './cardSkin';

describe('cardSkin', () => {
  it('puts together the pieces the player picked', () => {
    const skin = cardSkin({ background: 'NET', frame: 'LEGEND', accent: 'BLUE' });
    expect(skin.background).toBe(BACKGROUNDS.NET);
    expect(skin.frame).toBe(FRAMES.LEGEND);
    expect(skin.accent).toBe(ACCENTS.BLUE);
    // The ceremony takes the light of the frame.
    expect(skin.reveal.light).toBe('legend');
  });

  it('falls back to the default piece for an unknown or missing code', () => {
    expect(cardSkin(null)).toEqual(DEFAULT_SKIN);
    expect(cardSkin({ background: 'MOON', frame: 'GOLD' })).toEqual(cardSkin({ frame: 'GOLD' }));
    // Not a key of any object: "toString" is no frame.
    expect(cardSkin({ frame: 'toString' })).toEqual(DEFAULT_SKIN);
  });
});

/** `token` printed at `opacity` over the card, as a hex value. */
function printed(colors: Record<ColorToken, string>, token: ColorToken, opacity: number): string {
  const over = toRgbChannels(colors[token]).split(' ').map(Number);
  const under = toRgbChannels(colors.surface).split(' ').map(Number);
  return `#${under
    .map((channel, index) => Math.round(channel * (1 - opacity) + over[index]! * opacity))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
}

describe.each(['light', 'dark'] as const)('the card stays readable, %s theme', (scheme) => {
  const colors = palette[scheme];
  const texts: ColorToken[] = [
    'ink',
    'ink-muted',
    ...Object.values(ACCENTS).map((accent) => accent.text),
  ];

  test.each(Object.entries(BACKGROUNDS))('every text on the background %s', (_code, look) => {
    for (const token of look.tokens) {
      for (const text of texts) {
        expect(
          contrastRatio(colors[text], printed(colors, token, look.opacity)),
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test.each(Object.entries(ACCENTS))('the overall rating on the accent %s', (_code, accent) => {
    expect(contrastRatio(colors[accent.onBlock], colors[accent.block])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('sparks', () => {
  it('spreads them evenly around the card, every other one nearer', () => {
    const ring = sparks(4);
    expect(ring).toHaveLength(4);
    expect(ring[0].x).toBeCloseTo(200);
    expect(ring[0].y).toBeCloseTo(0);
    expect(ring[1].x).toBeCloseTo(0);
    expect(ring[1].y).toBeCloseTo(150);
    expect(ring[2].x).toBeCloseTo(-200);
  });

  it('makes every third one bigger', () => {
    expect(sparks(6).map((spark) => spark.size)).toEqual([12, 7, 7, 12, 7, 7]);
  });
});

describe('rayAngles', () => {
  it('spreads the bars over half a turn', () => {
    expect(rayAngles(12)).toEqual([0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165]);
  });
});
