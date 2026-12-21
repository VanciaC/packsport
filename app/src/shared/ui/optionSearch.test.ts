import { searchOptions } from './optionSearch';

const options = ['Le Five Lyon Gerland', 'UrbanSoccer Lyon', 'Le Five, Créteil'].map((label) => ({
  label,
}));
const found = (query: string) => searchOptions(options, query).map(({ label }) => label);

describe('searchOptions', () => {
  it('keeps every option without a search', () => {
    expect(found('  ')).toHaveLength(3);
  });

  it('ignores case, accents and punctuation', () => {
    expect(found('five creteil')).toEqual(['Le Five, Créteil']);
  });

  it('wants every word, in any order', () => {
    expect(found('lyon five')).toEqual(['Le Five Lyon Gerland']);
    expect(found('lyon')).toEqual(['Le Five Lyon Gerland', 'UrbanSoccer Lyon']);
    expect(found('paris')).toEqual([]);
  });
});
