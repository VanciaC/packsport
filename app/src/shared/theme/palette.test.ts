import {
  type ColorToken,
  colorTokens,
  contrastRatio,
  cssVariables,
  palette,
  type Scheme,
  toRgbChannels,
} from './palette';

/** Each text colour and the backgrounds the screens put it on. */
const readablePairs: [ColorToken, ColorToken][] = [
  ['ink', 'canvas'],
  ['ink', 'surface'],
  ['ink-muted', 'canvas'],
  ['ink-muted', 'surface'],
  ['brand', 'canvas'], // links
  ['brand', 'surface'], // secondary button label
  ['brand-dark', 'brand-soft'], // success notice, radar category chips
  ['on-brand', 'brand'], // primary button label
  ['danger', 'danger-soft'], // error notice
  ['danger', 'surface'],
  ['gold', 'gold-soft'], // fair play chip
];

const schemes: Scheme[] = ['light', 'dark'];

describe.each(schemes)('%s theme', (scheme) => {
  test.each(readablePairs)('%s text on %s reaches 4.5:1 (WCAG AA)', (text, background) => {
    expect(
      contrastRatio(palette[scheme][text], palette[scheme][background]),
    ).toBeGreaterThanOrEqual(4.5);
  });

  test('defines every token', () => {
    expect(Object.keys(palette[scheme]).sort()).toEqual([...colorTokens].sort());
  });
});

test('computes the WCAG contrast ratio', () => {
  expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  // Order does not matter.
  expect(contrastRatio('#1F7A4D', '#FFFFFF')).toBeCloseTo(contrastRatio('#FFFFFF', '#1F7A4D'), 10);
});

test('turns a palette into CSS variables Tailwind can read', () => {
  expect(toRgbChannels('#1F7A4D')).toBe('31 122 77');
  expect(cssVariables(palette.light)['--color-brand']).toBe('31 122 77');
  expect(Object.keys(cssVariables(palette.dark))).toHaveLength(colorTokens.length);
});
