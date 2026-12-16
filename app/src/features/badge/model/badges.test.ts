import {
  badgeNews,
  byFamily,
  emptyTierText,
  filterCounts,
  levelText,
  profileShowcase,
  progressRatio,
  progressText,
  rarityText,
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
  reason: null,
  comment: null,
  share: null,
  ...change,
});

describe('the badges of a profile (#328)', () => {
  const won = (code: string, tier: Badge['tier']) => badge({ code, tier, level: 1 });

  it('puts the three rarest apart, then the others by level', () => {
    const { featured, others } = profileShowcase([
      won('A', null),
      won('B', 'BRONZE'),
      won('C', 'GOLD'),
      won('D', 'LEGEND'),
      won('E', 'BRONZE'),
      won('F', 'DIAMOND'),
      badge({ code: 'LOCKED' }),
    ]);
    expect(featured.map(({ code }) => code)).toEqual(['D', 'F', 'C']);
    expect(others.map(({ tier, badges }) => [tier, badges.map(({ code }) => code)])).toEqual([
      ['BRONZE', ['B', 'E']],
      [null, ['A']],
    ]);
  });

  it('has nothing more to show with three badges or fewer', () => {
    expect(profileShowcase([won('A', null)]).others).toEqual([]);
    expect(profileShowcase([])).toEqual({ featured: [], others: [] });
  });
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

  it('filters by level, together with the family (#315)', () => {
    expect(showcase(all, 'ALL', 'GOLD')).toEqual([gold]);
    expect(showcase(all, 'ALL', 'SINGLE')).toEqual([single]);
    expect(showcase(all, 'PERFORMANCE', 'BRONZE')).toEqual([bronze]);
    expect(showcase(all, 'PERFORMANCE', 'GOLD')).toEqual([]);
    expect(showcase(all, 'ALL', null)).toHaveLength(all.length);
  });

  it('counts the families at the level chosen', () => {
    const counts = filterCounts(all, 'BRONZE');
    expect(counts.find((f) => f.filter === 'ALL')?.unlocked).toBe(1);
    expect(counts.find((f) => f.filter === 'PERFORMANCE')?.unlocked).toBe(1);
    expect(counts.find((f) => f.filter === 'REGULARITY')?.unlocked).toBe(0);
  });

  it('says so when there is nothing at that level', () => {
    expect(emptyTierText('DIAMOND', 'PROGRESSION')).toBe(
      'Pas encore de badge Diamant dans Progression. Il ne tient qu’à toi.',
    );
    expect(emptyTierText('SINGLE', 'ALL')).toContain('badge sans palier.');
  });
});

describe('feats (#316)', () => {
  const feat = badge({
    code: 'IMMORTAL',
    title: 'Immortel',
    levels: 1,
    tier: 'MYTHIC',
    measure: 412,
    next: 1000,
  });
  const reached = { ...feat, level: 1, measure: 1000, next: null };
  const legend = badge({ code: 'GOALS', level: 6, levels: 6, tier: 'LEGEND', next: null });

  it('counts a feat although it has one level, the thousands apart', () => {
    expect(progressText(feat)).toBe('412 / 1\u202f000');
    expect(progressRatio(feat)).toBeCloseTo(0.412);
    expect(progressText(reached)).toBeNull();
  });

  it('names it before and after it is reached', () => {
    expect(levelText(feat)).toBe('Mythique · à débloquer');
    expect(levelText(reached)).toBe('Mythique');
  });

  it('puts a feat I have above a legend, and one to do among the locked', () => {
    expect(showcase([legend, reached], 'ALL')).toEqual([reached, legend]);
    expect(showcase([feat, legend], 'ALL')).toEqual([legend, feat]);
  });

  it('shows every feat at the mythic level, and counts only mine', () => {
    expect(showcase([feat, legend], 'ALL', 'MYTHIC')).toEqual([feat]);
    expect(tierCounts([feat, legend]).tiers.MYTHIC).toBe(0);
    expect(tierCounts([reached]).tiers.MYTHIC).toBe(1);
    expect(filterCounts([feat, legend], 'MYTHIC')[0]?.unlocked).toBe(0);
  });
});

describe('rarityText (#316)', () => {
  it('says how many have it, or went as high', () => {
    expect(rarityText(badge({ share: 12.5 }))).toBe('Possédé par 12,5 % des joueurs');
    expect(rarityText(badge({ share: 6, level: 3, levels: 6, tier: 'GOLD' }))).toBe(
      '6 % des joueurs sont arrivés à ce niveau',
    );
    expect(rarityText(badge({ share: 0 }))).toBe('Personne ne l’a encore');
    expect(rarityText(badge({ share: null }))).toBeNull();
  });
});
