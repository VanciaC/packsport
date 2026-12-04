import { withCount, withNews } from './badgeLabel';

describe('withCount', () => {
  test('reads the things left to do with the label', () => {
    expect(withCount('Noter', 4)).toBe('Noter, 4 à faire');
    expect(withCount('Noter', 0)).toBe('Noter');
  });
});

describe('withNews', () => {
  test('reads the news with the label', () => {
    expect(withNews('Mon Pack', 'nouvelle carte')).toBe('Mon Pack, nouvelle carte');
    expect(withNews('Mon Pack', null)).toBe('Mon Pack');
  });
});
