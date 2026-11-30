import { categoryLabel } from './categoryLabel';

describe('categoryLabel', () => {
  test.each([
    ['SPEED', 'Vitesse', 'VIT'],
    ['TECHNIQUE', 'Technique', 'TEC'],
    ['PASSING', 'Passe', 'PAS'],
    ['SHOOTING', 'Frappe', 'FRA'],
    ['DEFENDING', 'Défense', 'DÉF'],
    ['TEAMWORK', 'Jeu collectif', 'COL'],
  ])('%s is "%s" (%s)', (code, name, short) => {
    expect(categoryLabel(code, 'ignored')).toEqual({ name, short });
  });

  test('an unknown category keeps the API name', () => {
    expect(categoryLabel('AGILITY', 'Agility')).toEqual({ name: 'Agility', short: 'AGI' });
  });

  test('falls back to the code when the API sends no name', () => {
    expect(categoryLabel('AGILITY', undefined)).toEqual({ name: 'AGILITY', short: 'AGI' });
  });
});
