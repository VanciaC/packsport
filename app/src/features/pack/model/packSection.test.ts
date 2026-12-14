import { asPackSection, slideFrom } from './packSection';

describe('asPackSection (#56)', () => {
  it('reads the section of a link', () => {
    expect(asPackSection('history')).toBe('history');
    expect(asPackSection('badges')).toBe('badges');
  });

  it('opens on the card otherwise', () => {
    expect(asPackSection(undefined)).toBe('card');
    expect(asPackSection('elsewhere')).toBe('card');
  });
});

describe('slideFrom', () => {
  it('slides from the side of the section, like the tabs', () => {
    expect(slideFrom('card', 'badges')).toBe(1);
    expect(slideFrom('badges', 'history')).toBe(-1);
  });
});
