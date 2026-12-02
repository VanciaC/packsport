import { progressChange, progressSeries, progressText, type ProgressEntry } from './progress';

const at = (
  overall: number | null,
  speed: number | null = overall,
  locked = false,
): ProgressEntry => ({
  overall,
  locked,
  categories: [
    { code: 'SPEED', rating: speed },
    { code: 'PASSING', rating: 5 },
  ],
});

describe('progressSeries', () => {
  test('oldest first, for the overall rating or one category', () => {
    // The history is latest first.
    const entries = [at(7.4, 8), at(6.8, 6.5), at(6.0, 7)];
    expect(progressSeries(entries, 'OVERALL')).toEqual([6.0, 6.8, 7.4]);
    expect(progressSeries(entries, 'SPEED')).toEqual([7, 6.5, 8]);
  });

  test('leaves out locked matches and hidden values', () => {
    const entries = [at(9, 9, true), at(null), at(6.8), at(6.0, null)];
    expect(progressSeries(entries, 'OVERALL')).toEqual([6.0, 6.8]);
    expect(progressSeries(entries, 'SPEED')).toEqual([6.8]);
  });

  test('an unknown category has no value', () => {
    expect(progressSeries([at(7)], 'AGILITY')).toEqual([]);
  });
});

describe('progressChange', () => {
  test('latest minus first, without float noise', () => {
    expect(progressChange([6.0, 6.8, 7.4])).toBe(1.4);
    expect(progressChange([7.3, 7.1])).toBe(-0.2);
  });

  test('none under two values', () => {
    expect(progressChange([7])).toBeNull();
    expect(progressChange([])).toBeNull();
  });
});

describe('progressText', () => {
  test('says over which span', () => {
    expect(progressText(0.6, 'LAST_30_DAYS')).toBe('+0.6 sur 30 jours');
    expect(progressText(-0.2, 'SEASON')).toBe('−0.2 depuis le début de la saison');
    expect(progressText(0, 'ALL_TIME')).toBe('0.0 depuis ton premier match noté');
    expect(progressText(null, 'ALL_TIME')).toBe('Deux matchs notés et ta courbe apparaît');
  });
});
