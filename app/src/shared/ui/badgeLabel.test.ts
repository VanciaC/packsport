import { withCount, withNews } from './badgeLabel';

describe('withCount', () => {
  test('reads the things left to do with the label', () => {
    expect(withCount('Noter', 4)).toBe('Noter, 4 à faire');
    expect(withCount('Noter', 0)).toBe('Noter');
  });
});

describe('withNews', () => {
  test('reads the news with the label, singular or plural', () => {
    expect(withNews('Ma carte', 3)).toBe('Ma carte, 3 nouveautés');
    expect(withNews('Ma carte', 1)).toBe('Ma carte, 1 nouveauté');
    expect(withNews('Ma carte', 0)).toBe('Ma carte');
  });
});
