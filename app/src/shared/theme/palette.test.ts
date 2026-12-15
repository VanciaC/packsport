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
  ['danger', 'canvas'], // a field's error under it (#182)
  ['surface', 'danger'], // urgent deadline badge (#45)
  ['success', 'success-soft'], // the winning score (#45)
  ['success', 'surface'],
  ['ink', 'raised'], // avatars, selected items
  ['ink-muted', 'raised'],
  ['brand', 'raised'], // active sidebar entry, selected category bar (#123)
  ['on-highlight', 'highlight'], // the yellow card blocks
  // A badge's medal and its icon (#56).
  ['on-highlight', 'bronze'],
  ['on-highlight', 'silver'],
  ['on-highlight', 'gold'],
  ['on-highlight', 'platinum'],
  ['on-highlight', 'diamond'],
  ['on-highlight', 'legend'],
  ['on-highlight', 'bronze-hi'],
  ['on-highlight', 'bronze-lo'],
  ['on-highlight', 'silver-hi'],
  ['on-highlight', 'silver-lo'],
  ['on-highlight', 'gold-hi'],
  ['on-highlight', 'gold-lo'],
  ['on-highlight', 'platinum-hi'],
  ['on-highlight', 'platinum-lo'],
  ['on-highlight', 'diamond-hi'],
  ['on-highlight', 'diamond-lo'],
  ['on-highlight', 'legend-hi'],
  ['on-highlight', 'legend-lo'],
  // A mythic badge (#316): on its night, or on its flat colour.
  ['on-mythic', 'mythic-night-hi'],
  ['on-mythic', 'mythic-night'],
  ['on-mythic', 'mythic-night-lo'],
  ['on-highlight', 'mythic'],
  ['self', 'surface'], // the player's own view
  ['self', 'canvas'],
  ['fair-play', 'fair-play-soft'], // fair play chip
  ['fair-play', 'surface'],
  // Chart series (the progress chart): lines and legend text on a panel or the page.
  ...(['series-1', 'series-2', 'series-3', 'series-4', 'series-5', 'series-6'] as const).flatMap(
    (series): [ColorToken, ColorToken][] => [
      [series, 'surface'],
      [series, 'canvas'],
    ],
  ),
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
  expect(contrastRatio('#FFD23F', '#0B1230')).toBeCloseTo(contrastRatio('#0B1230', '#FFD23F'), 10);
});

test('turns a palette into CSS variables Tailwind can read', () => {
  expect(toRgbChannels('#FFD23F')).toBe('255 210 63');
  expect(cssVariables(palette.dark)['--color-brand']).toBe('255 210 63');
  expect(Object.keys(cssVariables(palette.dark))).toHaveLength(colorTokens.length);
});
