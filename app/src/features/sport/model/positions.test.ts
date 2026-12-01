import { positionLabel } from './positions';

describe('positionLabel', () => {
  test('names the football positions in French', () => {
    expect(positionLabel('GOALKEEPER')).toBe('Gardien');
    expect(positionLabel('VERSATILE', 'Versatile')).toBe('Polyvalent');
  });

  test('falls back to the API name, then to the code', () => {
    expect(positionLabel('POINT_GUARD', 'Point guard')).toBe('Point guard');
    expect(positionLabel('POINT_GUARD')).toBe('POINT_GUARD');
  });
});
