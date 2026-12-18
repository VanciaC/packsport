import { coachComment } from './coachComment';
import type { RadarLine } from './myCard';

const line = (code: string, value: number | null, shown = value !== null): RadarLine => ({
  code,
  name: code,
  short: code,
  value,
  rating: value,
  raterCount: shown ? 5 : 1,
  shown,
  selfValue: null,
  selfRating: null,
  gapRating: null,
  change: null,
});

const profile = (speed: number | null, defending: number | null, passing: number | null = 6) => [
  line('SPEED', speed),
  line('PASSING', passing),
  line('DEFENDING', defending),
];

describe('coachComment (#361)', () => {
  it('nothing before the ratings', () => {
    expect(coachComment(profile(null, null, null), { id: 'a', name: 'Léa' })).toBeNull();
  });

  it('names the player, their strength and what to work on', () => {
    const text = coachComment(profile(8.2, 4.1), { id: 'a', name: 'Léa', sex: 'WOMAN' })!;
    expect(text).toContain('Léa');
    expect(text).toMatch(/flèche|accélère/);
    expect(text).toMatch(/défen/);
  });

  it('the same profile keeps the same words', () => {
    const lines = profile(8.2, 4.1);
    expect(coachComment(lines, { id: 'a', name: 'Léa' })).toBe(
      coachComment([...lines], { id: 'a', name: 'Léa' }),
    );
  });

  it('agrees with the sex', () => {
    const lines = [line('TECHNIQUE', 9), line('SHOOTING', 3), line('SPEED', 6)];
    const ids = Array.from({ length: 40 }, (_, i) => `p${i}`);
    const her = ids.map((id) => coachComment(lines, { id, name: 'Léa', sex: 'WOMAN' })).join(' ');
    const him = ids.map((id) => coachComment(lines, { id, name: 'Hugo', sex: 'MAN' })).join(' ');
    expect(her).toContain('une vraie magicienne');
    expect(her).not.toContain('un vrai magicien');
    expect(him).toContain('un vrai magicien');
  });

  it('at least fifteen phrasings for one strength and one weakness', () => {
    const lines = profile(8.2, 4.1);
    const texts = new Set(
      Array.from({ length: 300 }, (_, i) =>
        coachComment(lines, { id: `player-${i}`, name: 'Léa', sex: 'WOMAN' }),
      ),
    );
    expect(texts.size).toBeGreaterThanOrEqual(15);
  });

  it('a balanced profile is said so', () => {
    const text = coachComment(profile(6.1, 6.0, 6.3), { id: 'a', name: 'Sami', sex: 'MAN' })!;
    expect(text).toMatch(/complet|équilibré|fait tout bien/);
    expect(text).not.toContain('mais');
  });

  it('one category rated: its strength only', () => {
    expect(coachComment(profile(7, null, null), { id: 'a', name: 'Noé' })).toMatch(
      /^Noé, .* Les autres catégories attendent encore leurs notes\.$/,
    );
  });

  it('a nameless player is still spoken of', () => {
    expect(coachComment(profile(8, 4), { id: 'a', sex: 'WOMAN' })).toMatch(
      /^Cette joueuse|cette joueuse/,
    );
  });
});
