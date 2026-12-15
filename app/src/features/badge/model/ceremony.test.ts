import type { Badge } from './badges';
import { ceremony, MAX_PLAYED, showOf, unlockKey } from './ceremony';

const badge = (change: Partial<Badge>): Badge => ({
  code: 'MATCHES',
  title: 'Bête de terrain',
  family: 'REGULARITY',
  level: 1,
  levels: 6,
  tier: 'BRONZE',
  unit: 'COUNT',
  goal: '',
  measure: 10,
  next: 25,
  secret: false,
  atout: null,
  unlockedAt: null,
  isNew: true,
  reason: 'Tu as joué 10 matchs.',
  comment: '…',
  share: null,
  ...change,
});

const legend = badge({ code: 'GOALS', level: 6, tier: 'LEGEND' });
const gold = badge({ code: 'WINS', level: 3, tier: 'GOLD' });
const bronze = badge({});
const single = badge({ code: 'HAT_TRICK', levels: 1, tier: null });

describe('ceremony (#315)', () => {
  it('plays the rarest last and recaps it first', () => {
    const { played, all } = ceremony([bronze, legend, single, gold]);
    expect(played.map((b) => b.code)).toEqual(['HAT_TRICK', 'MATCHES', 'WINS', 'GOALS']);
    expect(all.map((b) => b.code)).toEqual(['GOALS', 'WINS', 'MATCHES', 'HAT_TRICK']);
  });

  it('plays only the rarest of many, and recaps them all', () => {
    const many = [...Array.from({ length: 30 }, (_, i) => badge({ code: `B${i}` })), legend, gold];
    const { played, all } = ceremony(many);
    expect(played).toHaveLength(MAX_PLAYED);
    expect(played.slice(-2).map((b) => b.code)).toEqual(['WINS', 'GOALS']);
    expect(all).toHaveLength(32);
  });

  it('gives a rarer badge a bigger show, from none to mythic', () => {
    const tiers = [
      null,
      'BRONZE',
      'SILVER',
      'GOLD',
      'PLATINUM',
      'DIAMOND',
      'LEGEND',
      'MYTHIC',
    ] as const;
    const shows = tiers.map((tier) => showOf(badge({ tier })));
    for (let i = 1; i < shows.length; i++) {
      expect(shows[i].charge).toBeGreaterThanOrEqual(shows[i - 1].charge);
      expect(shows[i].sparks).toBeGreaterThanOrEqual(shows[i - 1].sparks);
    }
    expect(showOf(legend).confetti).toBeGreaterThan(0);
    expect(showOf(single).quake).toBe(false);
  });

  it('is news again at another level', () => {
    expect(unlockKey(bronze)).not.toBe(unlockKey(badge({ level: 2, tier: 'SILVER' })));
  });
});
