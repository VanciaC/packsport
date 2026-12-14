import { centerDetail, centerLabel, highlight, searchableText } from './centers';

describe('searchableText', () => {
  it('waits for three characters (#292)', () => {
    expect(searchableText(' to ', null)).toBeNull();
    expect(searchableText(' tou ', null)).toBe('tou');
  });

  it('does not search again for the center just picked', () => {
    const picked = { id: 'c1', label: 'Le Five, Créteil' };
    expect(searchableText('Le Five, Créteil', picked)).toBeNull();
    expect(searchableText('Le Five, Crét', picked)).toBe('Le Five, Crét');
  });
});

describe('centerLabel', () => {
  it('adds the city', () => {
    expect(centerLabel({ name: 'Le Five', city: 'Créteil' })).toBe('Le Five, Créteil');
  });

  it('is the name alone when it says the city, accents and case aside', () => {
    expect(centerLabel({ name: 'UrbanSoccer de Toulouse-Sept Deniers', city: 'Toulouse' })).toBe(
      'UrbanSoccer de Toulouse-Sept Deniers',
    );
    expect(centerLabel({ name: 'LE CINQ DE SAINT ETIENNE', city: 'Saint-Étienne' })).toBe(
      'LE CINQ DE SAINT ETIENNE',
    );
  });
});

describe('centerDetail', () => {
  it('gives the city, postal code and pitches', () => {
    expect(centerDetail({ city: 'Créteil', postalCode: '94000', pitchCount: 4 })).toBe(
      'Créteil (94000) · 4 terrains',
    );
    expect(centerDetail({ city: 'Orsay', postalCode: null, pitchCount: 1 })).toBe(
      'Orsay · 1 terrain',
    );
  });
});

describe('highlight (#292)', () => {
  const bold = (name: string, query: string) =>
    highlight(name, query)
      .filter((piece) => piece.match)
      .map((piece) => piece.text);

  it('marks each word at the start of a word of the name first', () => {
    expect(bold('Soccer Park Villeurbanne', 'urban s')).toEqual(['S', 'urban']);
    expect(bold('Urban Five Lyon', 'urban')).toEqual(['Urban']);
  });

  it('ignores accents and case, and keeps the name as written', () => {
    expect(bold('Le Cinq de Saint-Étienne', 'etien')).toEqual(['Étien']);
    expect(
      highlight('Le Cinq de Saint-Étienne', 'etien')
        .map((piece) => piece.text)
        .join(''),
    ).toBe('Le Cinq de Saint-Étienne');
  });

  it('marks nothing for a word the name does not have', () => {
    expect(bold('Soccer Park', 'socer')).toEqual([]);
  });
});
