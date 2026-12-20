import { newsOf, newsSticker, type NewsItem } from './news';

const row = (key: string, pages: NewsItem['pages'], badge = 0): NewsItem => ({
  key,
  icon: 'star',
  label: key,
  detail: '',
  badge,
  target: { pathname: '/' },
  pages,
});

const items = [
  row('rate', ['rate']),
  row('challenge', ['matches', 'teams']),
  row('stats', ['matches']),
  row('friend', ['friends']),
];

const keys = (list: NewsItem[]) => list.map((item) => item.key);

describe('newsOf (#392)', () => {
  it('keeps only the rows of the page, in the order of the whole list', () => {
    expect(keys(newsOf(items, ['matches']))).toEqual(['challenge', 'stats']);
  });

  it('shows a row on every page it belongs to', () => {
    expect(keys(newsOf(items, ['teams']))).toEqual(['challenge']);
  });

  it('gathers several pages without repeating a row: "Social" holds the teams and the friends', () => {
    expect(keys(newsOf(items, ['teams', 'friends']))).toEqual(['challenge', 'friend']);
  });

  it('is empty for a page with nothing new: no panel', () => {
    expect(newsOf(items, ['pack'])).toEqual([]);
  });
});

describe('newsSticker (#395)', () => {
  it('says "du nouveau" when the pages have news, whatever their counts', () => {
    const list = [row('stats', ['matches']), row('invitations', ['matches'], 3)];
    expect(newsSticker(list, ['matches'])).toBe('du nouveau');
    expect(newsSticker(list, ['teams', 'matches'])).toBe('du nouveau');
  });

  it('is null for pages with nothing new: no sticker', () => {
    expect(newsSticker([row('rate', ['rate'], 2)], ['pack'])).toBeNull();
    expect(newsSticker([], ['matches'])).toBeNull();
  });
});
