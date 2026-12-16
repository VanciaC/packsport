import { contrastRatio, palette } from '../palette';

import { crestOf } from './crest';
import { FRAMES } from './frames';
import {
  frameColour,
  AURAS,
  BACKGROUND_LIGHTS,
  BRIGHTEST_GROUND,
  cardArt,
  cardBox,
  cardInk,
  COLOURS,
} from './pieces';
import { cardTop, LAYOUTS } from './layout';
import { fragment } from './matter.glsl';
import { STARTER, starterIcon } from './starters';

/** The catalogue of the API (`CardReward`), by kind: a new piece there needs its drawing here. */
const CATALOGUE = {
  backgrounds:
    'CLASSIC PITCH NET FLOODLIGHTS JERSEY CHECKERS CONFETTI AURORA STANDS ALBUM TOP_CORNER NIGHT_PITCH LEGEND_SKY STAR_BIRTH GRAND_FINAL ETERNAL_SHIRTS CHAMPIONS_TUNNEL',
  frames:
    'CLASSIC ORIGINAL BRONZE SILVER GOLD PLATINUM DIAMOND LEGEND VINTAGE TROPHY BLAZE HIVE MATCH_NIGHT TOP_CORNER FLIGHT WALL SUPERNOVA NUMBER_TEN TIMELESS UNBEATEN',
  accents: 'CLASSIC YELLOW RED SKY CHALK GREEN BLUE ORANGE VIOLET TEAL PINK BRONZE GOLD',
  auras:
    'CLASSIC FRAME BACKGROUND SPOTLIGHTS TEAM DERBY SACRED_GRASS COUNTER COLD_BLOOD BIG_NIGHT STOPPAGE_TIME CROWNING SHINY SUPERNOVA NUMBER_TEN TIMELESS UNBEATEN',
};
const codes = (kind: keyof typeof CATALOGUE) => CATALOGUE[kind].split(' ');

describe('the pieces', () => {
  it.each([
    ['backgrounds', BACKGROUND_LIGHTS],
    ['frames', FRAMES],
    ['accents', COLOURS],
    ['auras', AURAS],
  ] as const)('draws every piece of the catalogue: %s', (kind, drawn) => {
    expect(Object.keys(drawn).sort()).toEqual(expect.arrayContaining(codes(kind).sort()));
  });

  it('draws the plain card for a missing or unknown code', () => {
    const plain = cardArt();
    expect(plain.fx).toBe('none');
    expect(plain.mythic).toBe(false);
    const odd = cardArt({ frame: 'MOON', background: 'toString', aura: 'NOPE', accent: '?' });
    expect({ ...odd, key: '' }).toEqual({ ...plain, key: '' });
  });
});

describe('the aura', () => {
  it('takes its effect from the frame or the background, and its colour apart', () => {
    const own = cardArt({ frame: 'BLAZE', aura: 'FRAME' });
    expect(own.fx).toBe(FRAMES.BLAZE?.fx);
    const dyed = cardArt({ frame: 'BLAZE', aura: 'FRAME', accent: 'BLUE' });
    expect(dyed.fx).toBe(own.fx);
    expect(dyed.palette).toEqual(COLOURS.BLUE);
  });

  it('burns in the colours of my team', () => {
    const settings = { teamColour1: '#112233', teamColour2: '#445566' };
    expect(cardArt({ aura: 'TEAM', settings }).glow).toEqual(['#112233', '#445566']);
  });
});

describe('the colours of a card (#325)', () => {
  const metals = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND', 'LEGEND'];

  it.each([
    {},
    { accent: 'RED' },
    { aura: 'DERBY' },
    { aura: 'TEAM', accent: 'BLUE' },
    { aura: 'BACKGROUND', background: 'NET' },
  ])('keep every metal apart: %j', (look) => {
    const seen = metals.map((frame) => cardArt({ ...look, frame }).metal.join());
    expect(new Set(seen).size).toBe(metals.length);
    expect(cardArt({ ...look, frame: 'GOLD' }).metal).toEqual(FRAMES.GOLD?.pal);
  });

  it('follow the one I choose, whatever the aura', () => {
    for (const aura of codes('auras')) {
      const art = cardArt({ frame: 'GOLD', aura, accent: 'GREEN' });
      expect(art.palette).toEqual(COLOURS.GREEN);
      expect(art.tint).toEqual(COLOURS.GREEN);
    }
  });

  it('leave the aura its own light', () => {
    const art = cardArt({ frame: 'GOLD', aura: 'DERBY', accent: 'GREEN' });
    expect(art.glow).toEqual(['#FF4D42', '#D3124B']);
    // Except the one that matches the background: it is dyed with it.
    const matching = { frame: 'GOLD', background: 'PITCH', aura: 'BACKGROUND', accent: 'RED' };
    expect(cardArt(matching).glow).toEqual(COLOURS.RED);
  });
});

describe('a dyed frame (#336)', () => {
  const settings = { frameDyed: true };

  it('takes the colour I chose, and keeps its metal without one', () => {
    expect(cardArt({ frame: 'GOLD', accent: 'RED', settings }).metal).toEqual(COLOURS.RED);
    expect(cardArt({ frame: 'GOLD', settings }).metal).toEqual(FRAMES.GOLD?.pal);
  });

  it('leaves the aura that matches it its own light', () => {
    const look = { frame: 'GOLD', aura: 'FRAME', accent: 'RED' };
    expect(cardArt({ ...look, settings }).glow).toEqual(cardArt(look).glow);
  });
});

describe('the top of the card (#336)', () => {
  it.each(LAYOUTS)(
    'keeps the rating, the photo and the crest apart, in the frame: %s',
    (layout) => {
      const inner = 146;
      const { photo, rating } = cardTop(layout);
      expect(Math.abs(rating.x - photo.x)).toBeGreaterThan(rating.room / 2 + photo.r);
      expect(Math.abs(rating.x) + rating.room / 2).toBeLessThan(inner);
      expect(Math.abs(photo.x) + photo.r).toBeLessThan(inner);
      // The point of the crest of a title goes down to 56.
      expect(rating.y - 45 * rating.plate).toBeGreaterThan(56);
    },
  );

  it('falls back on the photo on the right for a place it does not know', () => {
    expect(cardArt({ settings: { layout: 'PHOTO_CENTER' } }).layout).toBe('PHOTO_CENTER');
    expect(cardArt({ settings: { layout: 'toString' } }).layout).toBe('PHOTO_RIGHT');
  });
});

describe('the matters (#338)', () => {
  it('are each a program of their own: one for all of them froze the page for 12 s', () => {
    expect(fragment(7)).toContain('const int m=7;');
    expect(fragment(7)).not.toContain('uniform int m');
  });
});

describe('the ring of a photo (#331)', () => {
  it('has the metal of the frame, light at night and dark by day, the plain one when unknown', () => {
    expect(frameColour({ frame: 'GOLD' }, 'dark')).toBe(FRAMES.GOLD.pal[0]);
    expect(frameColour({ frame: 'GOLD' }, 'light')).toBe(FRAMES.GOLD.pal[1]);
    expect(frameColour({ frame: 'GONE' }, 'dark')).toBe(FRAMES.CLASSIC.pal[0]);
    const dyed = { frame: 'GOLD', accent: 'RED', settings: { frameDyed: true } };
    expect(frameColour(dyed, 'dark')).toBe(COLOURS.RED?.[0]);
  });
});

describe('the crest of a title', () => {
  it('is the one of its badge, or a plain one for a title open to everyone', () => {
    expect(crestOf({ title: 'Phénomène', family: 'PROGRESSION', tier: 'GOLD' })).toEqual({
      family: 'PROGRESSION',
      tier: 'GOLD',
    });
    expect(crestOf({ title: 'Le mur', code: 'WALL' })).toEqual({
      family: STARTER,
      tier: null,
      code: 'WALL',
    });
    expect(crestOf({ title: '  ' })).toBeNull();
  });

  it('has a picture of its own for each title open to everyone', () => {
    const icons = ['LAST_LINE', 'WALL', 'METRONOME', 'POACHER', 'SWISS_KNIFE'].map(starterIcon);
    expect(new Set([...icons, starterIcon('LATER')]).size).toBe(6);
  });
});

describe('a mythic card', () => {
  it.each([{ frame: 'SUPERNOVA' }, { background: 'GRAND_FINAL' }, { aura: 'TIMELESS' }])(
    'is one with any piece of a mythic set: %j',
    (look) => expect(cardArt(look).mythic).toBe(true),
  );

  it('is one with a feat as its title, even with its crest hidden', () => {
    const feat = { family: 'RECOGNITION', tier: 'MYTHIC' };
    expect(cardArt(null, feat).mythic).toBe(true);
    const hidden = cardArt({ settings: { crest: false } }, feat);
    expect(hidden.crest).toBeNull();
    expect(hidden.mythic).toBe(true);
    expect(cardArt(null, { ...feat, tier: 'LEGEND' }).mythic).toBe(false);
  });
});

it.each(codes('frames'))('the card %s keeps its whole height on the page', (frame) => {
  const art = cardArt({ frame }, { family: 'RECOGNITION', tier: 'LEGEND' });
  const box = cardBox(art);
  for (const point of art.frame.o) {
    expect(point[point.length - 1]).toBeGreaterThan(box.top);
    expect(point[point.length - 1]).toBeLessThan(box.top + box.height);
  }
  // A phone shows the ratings large enough: the room is not all given to the decorations.
  expect(box.width).toBeLessThanOrEqual(480);
});

describe('what is written on the card', () => {
  const looks = [
    ...codes('accents').map((accent) => ({ accent })),
    ...codes('frames').map((frame) => ({ frame, aura: 'FRAME' })),
    ...codes('backgrounds').map((background) => ({ background, aura: 'BACKGROUND' })),
    ...codes('auras').map((aura) => ({ aura })),
  ];

  it.each(['ink', 'ink-muted'] as const)('is readable: %s', (token) => {
    expect(contrastRatio(palette.dark[token], BRIGHTEST_GROUND)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(looks)('is readable: %j', (look) => {
    const ink = cardInk(cardArt(look));
    expect(contrastRatio(ink.text, BRIGHTEST_GROUND)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ink.text, ink.back)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ink.onBlock, ink.block)).toBeGreaterThanOrEqual(4.5);
  });
});
