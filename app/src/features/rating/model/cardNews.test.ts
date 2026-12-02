import { cardBadge, hasNews } from './cardNews';

describe('cardBadge', () => {
  test('counts the new ratings', () => {
    expect(cardBadge({ newRatings: 11, newMatchCard: true })).toBe(11);
    expect(cardBadge({ newRatings: 2, newMatchCard: false })).toBe(2);
  });

  test('shows one for a new match card without new ratings', () => {
    expect(cardBadge({ newRatings: 0, newMatchCard: true })).toBe(1);
  });

  test('hides the badge when nothing is new or while it loads', () => {
    expect(cardBadge({ newRatings: 0, newMatchCard: false })).toBe(0);
    expect(cardBadge(undefined)).toBe(0);
    expect(hasNews(null)).toBe(false);
    expect(hasNews({ newRatings: 1, newMatchCard: false })).toBe(true);
  });
});
