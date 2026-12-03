import { centerDetail, centerLabel, searchableText } from './centers';

describe('searchableText', () => {
  it('waits for two characters', () => {
    expect(searchableText(' t ', null)).toBeNull();
    expect(searchableText(' to ', null)).toBe('to');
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
