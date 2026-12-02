import { sexLabel } from './sex';

describe('sexLabel', () => {
  it('names a declared sex', () => {
    expect(sexLabel('WOMAN')).toBe('Femme');
    expect(sexLabel('MAN')).toBe('Homme');
  });

  it('shows nothing when not defined', () => {
    expect(sexLabel(null)).toBeNull();
    expect(sexLabel(undefined)).toBeNull();
  });
});
