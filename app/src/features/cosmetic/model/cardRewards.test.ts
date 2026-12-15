import {
  isWorn,
  kindOptions,
  rewardNews,
  rewardProgress,
  wearing,
  type CardReward,
} from './cardRewards';

const reward = (overrides: Partial<CardReward> = {}): CardReward => ({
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
const look = {
  background: 'NET',
  frame: 'CLASSIC',
  accent: 'CLASSIC',
  aura: 'CLASSIC',
  ratingShape: 'CLASSIC',
  ratingStyle: 'CLASSIC',
};

describe('wearing', () => {
  it('changes only the piece of that kind', () => {
    expect(wearing(look, reward())).toEqual({ ...look, frame: 'GOLD' });
    expect(isWorn(look, reward())).toBe(false);
    expect(isWorn(wearing(look, reward()), reward())).toBe(true);
  });

  it('tells two pieces with the same code apart', () => {
    const background = reward({ kind: 'BACKGROUND', code: 'CLASSIC' });
    expect(isWorn(look, background)).toBe(false);
    expect(isWorn(look, reward({ code: 'CLASSIC' }))).toBe(true);
  });
});

describe('kindOptions', () => {
  it('counts what I have of each kind and points at the new ones', () => {
    const options = kindOptions([
      reward(),
      reward({ code: 'LEGEND', unlocked: false }),
      reward({ kind: 'ACCENT', code: 'BLUE', isNew: true }),
    ]);
    expect(options).toEqual([
      { value: 'BACKGROUND', label: 'Fond', detail: '0/0', dot: false },
      { value: 'FRAME', label: 'Cadre', detail: '1/2', dot: false },
      { value: 'AURA', label: 'Aura', detail: '0/0', dot: false },
      { value: 'ACCENT', label: 'Couleur', detail: '1/1', dot: true },
      { value: 'RATING_SHAPE', label: 'Note', detail: '0/0', dot: false },
      { value: 'RATING_STYLE', label: 'Style', detail: '0/0', dot: false },
    ]);
  });
});

describe('rewardProgress', () => {
  it('counts towards a collection, not towards a single badge', () => {
    expect(rewardProgress(reward({ unlocked: false, measure: 3, target: 5 }))).toBe('3 / 5');
    expect(rewardProgress(reward({ unlocked: false, measure: 0 }))).toBeNull();
    expect(rewardProgress(reward({ measure: 5, target: 5 }))).toBeNull();
  });
});

describe('rewardNews', () => {
  it('names one reward, counts several', () => {
    expect(rewardNews([reward()])).toBeNull();
    expect(rewardNews([reward({ isNew: true })])).toEqual({
      label: 'Nouvelle récompense !',
      detail: 'Cadre · Or',
      count: 1,
    });
    expect(rewardNews([reward({ isNew: true }), reward({ isNew: true })])?.label).toBe(
      '2 récompenses pour ta carte',
    );
  });
});
