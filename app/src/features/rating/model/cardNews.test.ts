import { cardNewsLabel, hasNews } from './cardNews';

describe('cardNewsLabel', () => {
  test('a new match card comes first', () => {
    expect(cardNewsLabel({ newRatings: 10, newMatchCard: true })).toBe('nouvelle carte');
    expect(cardNewsLabel({ newRatings: 0, newMatchCard: true })).toBe('nouvelle carte');
  });

  test('new ratings on the card already seen', () => {
    expect(cardNewsLabel({ newRatings: 2, newMatchCard: false })).toBe('nouvelles notes');
  });

  test('nothing new, or still loading', () => {
    expect(cardNewsLabel({ newRatings: 0, newMatchCard: false })).toBeNull();
    expect(cardNewsLabel(undefined)).toBeNull();
    expect(hasNews(null)).toBe(false);
    expect(hasNews({ newRatings: 1, newMatchCard: false })).toBe(true);
  });
});
