/**
 * The colours of the app, by role, in a light and a dark version: the single source of truth.
 * Tailwind classes (`bg-canvas`, `text-ink`...) read them through CSS variables set by
 * ThemeProvider; the few props that need a raw colour (spinners, placeholders) use
 * `useTheme().colors`.
 *
 * The PackSport identity is "a pitch under the floodlights": night blue and bright yellow.
 * The dark theme is the mock-up as drawn; the light theme keeps the same roles on a light
 * page, with night blue taking yellow's place wherever yellow would be unreadable.
 *
 * Every text colour must reach a 4.5:1 contrast on the background it sits on, in both
 * themes (spec §6, WCAG AA): palette.test.ts checks it.
 */
export const colorTokens = [
  'canvas',
  'surface',
  'raised',
  'line',
  'ink',
  'ink-muted',
  'brand',
  'brand-dark',
  'brand-soft',
  'on-brand',
  'highlight',
  'on-highlight',
  'self',
  'danger',
  'danger-soft',
  'success',
  'success-soft',
  'fair-play',
  'fair-play-soft',
  'series-1',
  'series-2',
  'series-3',
  'series-4',
  'series-5',
  'series-6',
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
  'legend',
  'bronze-hi',
  'bronze-lo',
  'silver-hi',
  'silver-lo',
  'gold-hi',
  'gold-lo',
  'platinum-hi',
  'platinum-lo',
  'diamond-hi',
  'diamond-lo',
  'legend-hi',
  'legend-lo',
  'bronze-deep',
  'silver-deep',
  'gold-deep',
  'platinum-deep',
  'diamond-deep',
  'legend-deep',
  'mythic',
  'mythic-hi',
  'mythic-lo',
  'mythic-sun',
  'mythic-mint',
  'mythic-night-hi',
  'mythic-night',
  'mythic-night-lo',
  'on-mythic',
  'family-progression-hi',
  'family-progression',
  'family-progression-lo',
  'family-regularity-hi',
  'family-regularity',
  'family-regularity-lo',
  'family-performance-hi',
  'family-performance',
  'family-performance-lo',
  'family-recognition-hi',
  'family-recognition',
  'family-recognition-lo',
  'family-collective-hi',
  'family-collective',
  'family-collective-lo',
  'family-secret-hi',
  'family-secret',
  'family-secret-lo',
] as const;

export type ColorToken = (typeof colorTokens)[number];
export type Scheme = 'light' | 'dark';
export type Colors = Record<ColorToken, string>;

/** The colours of the badges' emblems (#316), like their metals the same in both themes. */
const emblems = {
  // The shaded end of each metal on an emblem (#316), darker than -lo: no text sits on it.
  'bronze-deep': '#8A5527',
  'silver-deep': '#8390A8',
  'gold-deep': '#C48E00',
  'platinum-deep': '#5FA9BA',
  'diamond-deep': '#4F7FE8',
  'legend-deep': '#8A48C9',
  // The mythic level (#316): a holographic edge, from cyan to mint, around a night where its text
  // and picture are in on-mythic. `mythic` alone is its flat colour.
  mythic: '#B9A2FF',
  'mythic-hi': '#8FF3FF',
  'mythic-lo': '#FF9AD5',
  'mythic-sun': '#FFE38A',
  'mythic-mint': '#9CFFC6',
  'mythic-night-hi': '#4A2FB8',
  'mythic-night': '#1B1559',
  'mythic-night-lo': '#0A0E30',
  'on-mythic': '#F4F6FF',
  // The families of badges (#316): the inside of an emblem shades from -hi to -lo.
  'family-progression-hi': '#E3FFEF',
  'family-progression': '#6EE7A8',
  'family-progression-lo': '#1FA46A',
  'family-regularity-hi': '#E8F4FF',
  'family-regularity': '#7FB4E8',
  'family-regularity-lo': '#3A6A9E',
  'family-performance-hi': '#FFE9B0',
  'family-performance': '#FF8A3D',
  'family-performance-lo': '#D9341C',
  'family-recognition-hi': '#FFF4C2',
  'family-recognition': '#FFD23F',
  'family-recognition-lo': '#B97B00',
  'family-collective-hi': '#D9FFFA',
  'family-collective': '#4FD1C5',
  'family-collective-lo': '#1B8A86',
  'family-secret-hi': '#F3D2FF',
  'family-secret': '#C39BFF',
  'family-secret-lo': '#6C3FC0',
} as const;

export const palette: Record<Scheme, Colors> = {
  light: {
    canvas: '#F3F5FC', // page background
    surface: '#FFFFFF', // cards, inputs
    raised: '#E6EAF7', // selected items, avatars, secondary backgrounds
    line: '#CDD4EA', // borders
    ink: '#0B1230', // main text
    'ink-muted': '#4A5680', // secondary text, labels, placeholders
    brand: '#0B1230', // main action and links: yellow text would be unreadable on a light page
    'brand-dark': '#1F2B5E', // pressed button, text on brand-soft
    'brand-soft': '#FFF3C4', // success notice
    'on-brand': '#FFD23F', // text on a brand button: yellow on night blue
    highlight: '#FFD23F', // the yellow blocks of the card, the same in both themes
    'on-highlight': '#0B1230',
    self: '#0A6493', // the player's view of themselves
    danger: '#B4234A', // errors, a stat going down, a defeat
    'danger-soft': '#FDE8EE',
    success: '#0E6E43', // a victory, the winning score
    'success-soft': '#E1F6EA',
    'fair-play': '#0E6E43', // fair play, rated apart from the radar
    'fair-play-soft': '#E1F6EA',
    // The lines of a chart with several series (the progress chart's categories): told apart
    // by hue, each readable on the page as a legend's text.
    'series-1': '#2459C9', // blue
    'series-2': '#7A3FC4', // violet
    'series-3': '#0B7A75', // teal
    'series-4': '#B54D00', // orange
    'series-5': '#C2185B', // raspberry
    'series-6': '#2E7D32', // green
    // The six levels of a badge (#56), bronze to legend: medals filled with them, their icon in
    // on-highlight, the same in both themes like the yellow of the card.
    bronze: '#D08A4E',
    silver: '#C9D1E0',
    gold: '#FFD23F',
    platinum: '#A8E6F0',
    diamond: '#8FB8FF',
    legend: '#D08CFF',
    // The two ends of each level's metal (#56): a badge plate shades from -hi to -lo, its
    // text and icon in on-highlight on both ends.
    'bronze-hi': '#F2C49A',
    'bronze-lo': '#B9773F',
    'silver-hi': '#F6F8FC',
    'silver-lo': '#A3AEC2',
    'gold-hi': '#FFE98A',
    'gold-lo': '#E5AC00',
    'platinum-hi': '#E4FBFF',
    'platinum-lo': '#7CC8D8',
    'diamond-hi': '#E0EBFF',
    'diamond-lo': '#7AA3FF',
    'legend-hi': '#F3D2FF',
    'legend-lo': '#B57BEA',
    ...emblems,
  },
  dark: {
    canvas: '#0B1230',
    surface: '#16204A',
    raised: '#1F2B5E',
    line: '#2C3A72',
    ink: '#F4F6FF',
    'ink-muted': '#A9B4D6',
    brand: '#FFD23F',
    'brand-dark': '#FFE48A', // lighter when pressed: on a dark page, "pressed" reads as brighter
    'brand-soft': '#262A45',
    'on-brand': '#0B1230',
    highlight: '#FFD23F',
    'on-highlight': '#0B1230',
    self: '#4FC3FF',
    danger: '#FF8A9E',
    'danger-soft': '#3B1F3F',
    success: '#6EE7A8',
    'success-soft': '#15352F',
    'fair-play': '#6EE7A8',
    'fair-play-soft': '#15352F',
    'series-1': '#7FA8FF',
    'series-2': '#C39BFF',
    'series-3': '#4FD1C5',
    'series-4': '#FFA45C',
    'series-5': '#FF8FC0',
    'series-6': '#8BE07E',
    bronze: '#D08A4E',
    silver: '#C9D1E0',
    gold: '#FFD23F',
    platinum: '#A8E6F0',
    diamond: '#8FB8FF',
    legend: '#D08CFF',
    // The two ends of each level's metal (#56): a badge plate shades from -hi to -lo, its
    // text and icon in on-highlight on both ends.
    'bronze-hi': '#F2C49A',
    'bronze-lo': '#B9773F',
    'silver-hi': '#F6F8FC',
    'silver-lo': '#A3AEC2',
    'gold-hi': '#FFE98A',
    'gold-lo': '#E5AC00',
    'platinum-hi': '#E4FBFF',
    'platinum-lo': '#7CC8D8',
    'diamond-hi': '#E0EBFF',
    'diamond-lo': '#7AA3FF',
    'legend-hi': '#F3D2FF',
    'legend-lo': '#B57BEA',
    ...emblems,
  },
};

/** `#FFD23F` → `255 210 63`: the channel format Tailwind needs to apply opacity (`bg-brand/50`). */
export function toRgbChannels(hex: string): string {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((start) => parseInt(value.slice(start, start + 2), 16)).join(' ');
}

/** The CSS variables of one scheme: `--color-canvas: 243 245 252`, ... */
export function cssVariables(colors: Colors): Record<`--color-${ColorToken}`, string> {
  return Object.fromEntries(
    colorTokens.map((token) => [`--color-${token}`, toRgbChannels(colors[token])]),
  ) as Record<`--color-${ColorToken}`, string>;
}

/**
 * WCAG contrast ratio between two colours, from 1 (same colour) to 21 (black on white).
 * https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
 */
export function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = toRgbChannels(hex)
    .split(' ')
    .map((channel) => {
      const c = Number(channel) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
