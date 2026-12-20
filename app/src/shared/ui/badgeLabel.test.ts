import { withNews } from './badgeLabel';

describe('withNews', () => {
  test('reads the news with the label', () => {
    expect(withNews('Mon Pack', 'nouvelle carte')).toBe('Mon Pack, nouvelle carte');
    expect(withNews('Mon Pack', null)).toBe('Mon Pack');
    // #395: the entries without a word of their own.
    expect(withNews('Mes matchs', 'du nouveau')).toBe('Mes matchs, du nouveau');
  });
});
