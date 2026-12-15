import { contrastRatio, palette } from '../palette';

import { FRAMES } from './frames';
import {
  AURAS,
  BACKGROUND_LIGHTS,
  BRIGHTEST_GROUND,
  cardArt,
  cardBox,
  cardInk,
  COLOURS,
} from './pieces';

/** The catalogue of the API (`CardReward`), by kind: a new piece there needs its drawing here. */
const CATALOGUE = {
  backgrounds:
    'CLASSIC PITCH NET FLOODLIGHTS JERSEY CHECKERS CONFETTI AURORA STANDS ALBUM TOP_CORNER NIGHT_PITCH LEGEND_SKY STAR_BIRTH GRAND_FINAL ETERNAL_SHIRTS CHAMPIONS_TUNNEL',
  frames:
    'CLASSIC BRONZE SILVER GOLD PLATINUM DIAMOND LEGEND VINTAGE TROPHY BLAZE HIVE MATCH_NIGHT TOP_CORNER FLIGHT WALL SUPERNOVA NUMBER_TEN TIMELESS UNBEATEN',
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
    expect(cardArt({ aura: 'TEAM', settings }).palette).toEqual(['#112233', '#445566']);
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
