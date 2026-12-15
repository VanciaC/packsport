import type { Badge } from './badges';
import { asBadgeTier, badgeTitles, isRare, rarity, titleDetail } from './titles';

function badge(overrides: Partial<Badge>): Badge {
  return {
    code: 'MATCHES',
    title: 'Bête de terrain',
    family: 'REGULARITY',
    level: 1,
    levels: 6,
    tier: 'BRONZE',
    unit: 'COUNT',
    goal: '',
    measure: 1,
    next: 5,
    secret: false,
    atout: null,
    unlockedAt: '2026-12-01T10:00:00Z',
    isNew: false,
    reason: null,
    comment: null,
    share: null,
    ...overrides,
  };
}

describe('badgeTitles', () => {
  it('offers the badges I unlocked, the rarest first, then in the showcase order', () => {
    const titles = badgeTitles([
      badge({ code: 'MATCHES', title: 'Bête de terrain', tier: 'BRONZE' }),
      badge({ code: 'LOYAL', title: 'Fidèle au poste', tier: null, levels: 1, atout: 'LOYAL' }),
      badge({ code: 'PEAK', title: 'Phénomène', tier: 'DIAMOND' }),
      badge({ code: 'PROGRESS', title: 'Étoile montante', tier: 'LEGEND' }),
      badge({ code: 'WINS', title: 'Serial winner', tier: 'BRONZE' }),
    ]);
    expect(titles.map((title) => title.title)).toEqual([
      'Étoile montante',
      'Phénomène',
      'Bête de terrain',
      'Serial winner',
      'Fidèle au poste',
    ]);
  });

  it('saves a badge as badge:CODE, or as its own atout when it has one', () => {
    const titles = badgeTitles([
      badge({ code: 'PEAK', tier: 'DIAMOND' }),
      badge({ code: 'LOYAL', tier: null, atout: 'LOYAL' }),
    ]);
    expect(titles.map((title) => title.value)).toEqual(['badge:PEAK', 'LOYAL']);
  });

  it('leaves out the badges still locked and the secret ones I do not know', () => {
    expect(
      badgeTitles([badge({ level: 0, tier: null }), badge({ code: null, level: 0, secret: true })]),
    ).toEqual([]);
  });
});

describe('rarity', () => {
  it('ranks a feat first, then a legend, and a badge without levels last', () => {
    expect(rarity('MYTHIC')).toBe(0);
    expect(rarity('LEGEND')).toBe(1);
    expect(rarity('BRONZE')).toBe(6);
    expect(rarity(null)).toBe(7);
  });

  it('calls platinum and above rare', () => {
    expect(isRare('PLATINUM')).toBe(true);
    expect(isRare('LEGEND')).toBe(true);
    expect(isRare('GOLD')).toBe(false);
    expect(isRare(null)).toBe(false);
  });
});

describe('titleDetail', () => {
  it('names the level', () => {
    expect(titleDetail('DIAMOND')).toBe('Badge Diamant');
    expect(titleDetail(null)).toBe('Badge');
  });
});

describe('asBadgeTier', () => {
  it('reads a level the API sends, and nothing else', () => {
    expect(asBadgeTier('LEGEND')).toBe('LEGEND');
    expect(asBadgeTier('MYTHIC')).toBe('MYTHIC');
    expect(asBadgeTier('COSMIC')).toBeNull();
    expect(asBadgeTier(undefined)).toBeNull();
  });
});
