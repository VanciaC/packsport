import { joinPath } from './teamLink';

describe('joinPath', () => {
  it('opens the join page of a token', () => {
    expect(joinPath('aB3_x-Y9')).toBe('/join/aB3_x-Y9');
  });

  it('keeps an odd token inside the path', () => {
    expect(joinPath('a/b?c')).toBe('/join/a%2Fb%3Fc');
  });
});
