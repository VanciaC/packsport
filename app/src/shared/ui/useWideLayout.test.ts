import { isWide, WIDE_MIN_WIDTH } from './useWideLayout';

describe('isWide', () => {
  test('phones and tablets in portrait keep the mobile layout', () => {
    expect(isWide(390)).toBe(false);
    expect(isWide(768)).toBe(false);
    expect(isWide(WIDE_MIN_WIDTH - 1)).toBe(false);
  });

  test('a laptop or desktop window gets the desktop layout', () => {
    expect(isWide(WIDE_MIN_WIDTH)).toBe(true);
    expect(isWide(1440)).toBe(true);
  });
});
