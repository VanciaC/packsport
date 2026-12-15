import {
  badgeNews,
  byFamily,
  filterCounts,
  levelText,
  progressRatio,
  progressText,
  showcase,
  tierCounts,
  type Badge,
} from './badges';

const badge = (change: Partial<Badge>): Badge => ({
  code: 'MATCHES',
  title: 'Bête de terrain',
  family: 'REGULARITY',
  level: 0,
  levels: 4,
  tier: null,
  unit: 'COUNT',
  goal: 'Jouer 10 matchs',
  measure: 7,
  next: 10,
  secret: false,
  atout: null,
  unlockedAt: null,
  isNew: false,
  ...change,
});

describe('progress (#56)', () => {
  it('counts towards the next level', () => {
    expect(progressText(badge({}))).toBe('7 / 10');
    expect(progressRatio(badge({}))).toBe(0.7);
  });

  it('writes the progression in tenths of a point', () => {
    const progress = badge({
      code: 'PROGRESS',
      unit: 'GAIN',
      measure: 3,
      next: 5,
    });
    expect(progressText(progress)).toBe('+0,3 / +0,5');
    const peak = badge({ code: 'PEAK', unit: 'RATING', measure: 68, next: 70 });
    expect(progressText(peak)).toBe('6,8 / 7,0');
  });

  it('says nothing for one level, the top, or another player', () => {
    expect(progressText(badge({ levels: 1, next: 1, measure: 0 }))).toBeNull();
    expect(progressText(badge({ level: 4, next: null }))).toBeNull();
    expect(progressRatio(badge({ measure: null }))).toBeNull();
  });
});

describe('levelText', () => {
  it('names the metal and the level', () => {
    expect(levelText(badge({ level: 2, tier: 'SILVER', levels: 6 }))).toBe(
      'Argent · niveau 2 sur 6',
    );
    expect(levelText(badge({ level: 6, tier: 'LEGEND', levels: 6 }))).toBe(
      'Légende · niveau 6 sur 6',
    );
    expect(levelText(badge({ level: 1, levels: 1 }))).toBe('Débloqué');
    expect(levelText(badge({}))).toBe('À débloquer');
    expect(levelText(badge({ secret: true, code: null }))).toBe('Secret');
  });
});

describe('byFamily', () => {
  it('keeps the order of the API', () => {
    const groups = byFamily([
      badge({ family: 'PROGRESSION', code: 'PROGRESS' }),
      badge({}),
      badge({ code: 'LOYAL' }),
    ]);
    expect(groups.map((group) => [group.family, group.badges.length])).toEqual([
      ['PROGRESSION', 1],
      ['REGULARITY', 2],
    ]);
  });
});

describe('badgeNews', () => {
  it('names one new badge with its metal, or counts them', () => {
    expect(badgeNews([badge({})])).toBeNull();
    expect(badgeNews([badge({ isNew: true, level: 1, tier: 'BRONZE' })])).toEqual({
      label: 'Nouveau badge !',
      detail: 'Bête de terrain · Bronze',
      count: 1,
    });
    expect(badgeNews([badge({ isNew: true }), badge({ isNew: true })])?.label).toBe(
      '2 nouveaux badges',
    );
  });
});

describe('the showcase', () => {
  const locked = badge({ code: 'LOCKED', level: 0, measure: 2, next: 10, levels: 6 });
  const close = badge({ code: 'CLOSE', level: 0, measure: 8, next: 10, levels: 6 });
  const secret = badge({ code: null, family: 'SECRET', secret: true, level: 0 });
  const single = badge({ code: 'SINGLE', level: 1, levels: 1 });
  const gold = badge({ code: 'GOLD', level: 3, levels: 6, tier: 'GOLD' });
  const bronze = badge({
    code: 'BRONZE',
    family: 'PERFORMANCE',
    level: 1,
    levels: 6,
    tier: 'BRONZE',
  });
  const all = [secret, locked, single, close, bronze, gold];

  it('shows mine first, the highest level first, then the closest to unlock, secrets last', () => {
    expect(showcase(all, 'ALL').map((b) => b.code)).toEqual([
      'GOLD',
      'BRONZE',
      'SINGLE',
      'CLOSE',
      'LOCKED',
      null,
    ]);
  });

  it('filters by family', () => {
    expect(showcase(all, 'PERFORMANCE')).toEqual([bronze]);
  });

  it('counts each filter', () => {
    expect(filterCounts(all)[0]).toEqual({ filter: 'ALL', label: 'Tous', unlocked: 3, total: 6 });
    expect(filterCounts(all).find((f) => f.filter === 'SECRET')).toMatchObject({
      unlocked: 0,
      total: 1,
    });
  });

  it('counts the unlocked badges by level', () => {
    const counts = tierCounts(all);
    expect(counts.single).toBe(1);
    expect(counts.tiers.GOLD).toBe(1);
    expect(counts.tiers.BRONZE).toBe(1);
    expect(counts.tiers.LEGEND).toBe(0);
  });
});
