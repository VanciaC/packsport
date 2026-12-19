import { DEFAULT_SETTINGS } from '@/shared/theme/cardArt';

import type { CardReward, MyCardLook } from './cardRewards';
import {
  history,
  isSetWorn,
  mythicSets,
  shirtNumber,
  startHistory,
  surprise,
  titleGroups,
  UNDO_MAX,
  unlockedBy,
  wearingSet,
  startCategory,
  type CardTitle,
  type Draft,
} from './editor';

const reward = (overrides: Partial<CardReward>): CardReward => ({
  kind: 'FRAME',
  code: 'GOLD',
  title: 'Or',
  goal: 'Débloquer un badge Or',
  unlocked: true,
  measure: 1,
  target: 1,
  isNew: false,
  ...overrides,
});
const LOOK: MyCardLook = {
  background: 'CLASSIC',
  frame: 'CLASSIC',
  accent: 'BLUE',
  aura: 'CLASSIC',
  ratingShape: 'CLASSIC',
  ratingStyle: 'GLASS',
  ratingNumber: 'CLASSIC',
  settings: DEFAULT_SETTINGS,
};
const BADGE: CardTitle = {
  value: 'badge:PEAK',
  title: 'Phénomène',
  tier: 'GOLD',
  family: 'SECRET',
};
const START: Draft = { look: LOOK, title: null };
const framed = (frame: string): Draft => ({ ...START, look: { ...LOOK, frame } });

describe('history', () => {
  it('undoes the changes one by one', () => {
    let state = startHistory(START);
    state = history(state, { type: 'set', draft: framed('GOLD') });
    state = history(state, { type: 'set', draft: framed('LEGEND') });
    state = history(state, { type: 'undo' });
    expect(state.now).toEqual(framed('GOLD'));
    state = history(state, { type: 'undo' });
    expect(state.now).toEqual(START);
    expect(history(state, { type: 'undo' })).toBe(state);
  });

  it('undoes a slider dragged in one go, but not two gestures', () => {
    const at = (opacity: number): Draft => ({
      ...START,
      look: { ...LOOK, settings: { ...DEFAULT_SETTINGS, opacity } },
    });
    let state = startHistory(START);
    for (const opacity of [80, 70, 60]) {
      state = history(state, { type: 'set', draft: at(opacity), merge: 'opacity' });
    }
    expect(state.past).toEqual([START]);
    state = history(state, { type: 'set', draft: framed('GOLD') });
    expect(history(state, { type: 'undo' }).now).toEqual(at(60));
  });

  it('keeps no trace of a choice that changes nothing, nor more than it can undo', () => {
    let state = startHistory(START);
    expect(history(state, { type: 'set', draft: { ...START } })).toBe(state);
    for (let i = 0; i < UNDO_MAX + 5; i++) {
      state = history(state, { type: 'set', draft: framed(`F${i}`) });
    }
    expect(state.past).toHaveLength(UNDO_MAX);
  });
});

describe('the mythic sets', () => {
  const pieces = (unlocked: boolean) => [
    reward({ code: 'SUPERNOVA', title: 'Supernova', unlocked, isNew: unlocked }),
    reward({ kind: 'BACKGROUND', code: 'STAR_BIRTH', unlocked }),
    reward({ kind: 'AURA', code: 'SUPERNOVA', unlocked }),
    reward({}),
  ];

  it('puts the three pieces on together, in their own colours', () => {
    const [set] = mythicSets(pieces(true));
    expect(set).toMatchObject({ title: 'Supernova', unlocked: true, isNew: true });
    const look = wearingSet(LOOK, set!);
    expect(look).toMatchObject({
      frame: 'SUPERNOVA',
      background: 'STAR_BIRTH',
      aura: 'SUPERNOVA',
      accent: 'CLASSIC',
    });
    expect(isSetWorn(look, set!)).toBe(true);
    expect(isSetWorn({ ...look, aura: 'CLASSIC' }, set!)).toBe(false);
  });

  it('is locked until its feat is done', () => {
    expect(mythicSets(pieces(false))[0]?.unlocked).toBe(false);
  });
});

describe('surprise', () => {
  const rewards = [
    reward({ code: 'CLASSIC' }),
    reward({ code: 'GOLD' }),
    reward({ code: 'LEGEND', unlocked: false }),
    reward({ kind: 'AURA', code: 'CLASSIC' }),
  ];

  it('changes the card, with what I unlocked only', () => {
    for (const random of [0, 0.3, 0.6, 0.99]) {
      const { look } = surprise(START, rewards, [BADGE], () => random);
      // The only frame of mine that is not already on the card.
      expect(look.frame).toBe('GOLD');
      // Nothing else of that kind: it stays.
      expect(look.aura).toBe('CLASSIC');
    }
  });

  it('gives one of my badges as the title now and then, never an atout', () => {
    const atout: CardTitle = { value: 'WALL', title: 'Le mur', tier: null, family: null };
    expect(surprise(START, rewards, [atout, BADGE], () => 0).title).toEqual(BADGE);
    expect(surprise(START, rewards, [BADGE], () => 0.9).title).toBeNull();
    expect(surprise(START, rewards, [atout], () => 0).title).toBeNull();
  });
});

it('reads the number of a shirt', () => {
  expect(shirtNumber('7')).toBe(7);
  expect(shirtNumber('n°10')).toBe(10);
  expect(shirtNumber('')).toBeNull();
  expect(shirtNumber('0')).toBeNull();
});

describe('my titles (#326)', () => {
  const title = (value: string, tier: CardTitle['tier'], family: CardTitle['family']) => ({
    value,
    title: value,
    tier,
    family,
  });

  it('are grouped by level, the rarest first, the ones open to everyone last', () => {
    const groups = titleGroups([
      title('WALL', null, null),
      title('SINGLE', null, 'COLLECTIVE'),
      title('GOLD', 'GOLD', 'REGULARITY'),
      title('LEGEND', 'LEGEND', 'PROGRESSION'),
    ]);
    expect(groups.map(({ label, titles }) => [label, titles[0]?.value])).toEqual([
      ['Légende', 'LEGEND'],
      ['Or', 'GOLD'],
      ['Sans niveau', 'SINGLE'],
      ['Pour tous', 'WALL'],
    ]);
  });

  it('say how they were unlocked', () => {
    expect(unlockedBy('Tu as joué 10 matchs.')).toBe('Débloqué : tu as joué 10 matchs.');
    expect(unlockedBy(null)).toBeNull();
  });
});

describe('startCategory (#393)', () => {
  it('opens on the first category holding a new piece', () => {
    expect(
      startCategory([
        reward({ kind: 'FRAME', code: 'GOLD' }),
        reward({ kind: 'RATING_SHAPE', code: 'SHIELD', isNew: true }),
        reward({ kind: 'AURA', code: 'FLAME', isNew: true }),
      ]),
    ).toBe('AURA');
  });

  it('opens on the frames when nothing is new', () => {
    expect(startCategory([reward({})])).toBe('FRAME');
  });
});
