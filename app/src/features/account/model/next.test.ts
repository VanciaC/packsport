import { safeNext } from './next';

describe('safeNext', () => {
  it('keeps a path of the app', () => {
    expect(safeNext('/join/abc_DEF-123')).toBe('/join/abc_DEF-123');
    expect(safeNext('/')).toBe('/');
  });

  it('takes the first value when the parameter is repeated', () => {
    expect(safeNext(['/join/a', '/join/b'])).toBe('/join/a');
  });

  it('refuses anything that would leave the app', () => {
    expect(safeNext('https://evil.example')).toBeNull();
    expect(safeNext('//evil.example')).toBeNull();
    expect(safeNext('/\\evil.example')).toBeNull();
    expect(safeNext('join/abc')).toBeNull();
    expect(safeNext('javascript:alert(1)')).toBeNull();
  });

  it('is null when there is no parameter', () => {
    expect(safeNext(undefined)).toBeNull();
    expect(safeNext('')).toBeNull();
    expect(safeNext([])).toBeNull();
  });
});
