import { sheetOpens } from './sheet';

describe('sheetOpens', () => {
  it('goes to the nearest end when let go slowly', () => {
    expect(sheetOpens(100, 0, 400)).toBe(true);
    expect(sheetOpens(300, 0.1, 400)).toBe(false);
  });

  it('follows a flick, however short', () => {
    expect(sheetOpens(380, -0.8, 400)).toBe(true);
    expect(sheetOpens(20, 0.8, 400)).toBe(false);
  });
});
