/**
 * The colours of the app, by role, in a light and a dark version: the single source of truth.
 * Tailwind classes (`bg-canvas`, `text-ink`...) read them through CSS variables set by
 * ThemeProvider; the few props that need a raw colour (spinners, placeholders) use
 * `useTheme().colors`. Same greens as the project's other pages (pitch green).
 *
 * Every text colour must reach a 4.5:1 contrast on the background it sits on, in both
 * themes (spec §6, WCAG AA): palette.test.ts checks it.
 */
export const colorTokens = [
  'canvas',
  'surface',
  'line',
  'ink',
  'ink-muted',
  'brand',
  'brand-dark',
  'brand-soft',
  'on-brand',
  'danger',
  'danger-soft',
  'gold',
  'gold-soft',
] as const;

export type ColorToken = (typeof colorTokens)[number];
export type Scheme = 'light' | 'dark';
export type Colors = Record<ColorToken, string>;

export const palette: Record<Scheme, Colors> = {
  light: {
    canvas: '#F5F7F4', // page background
    surface: '#FFFFFF', // cards, inputs
    line: '#D6DED8', // borders
    ink: '#17211B', // main text
    'ink-muted': '#57655C', // secondary text, hints, placeholders
    brand: '#1F7A4D', // buttons, links
    'brand-dark': '#155C39', // pressed button, text on brand-soft
    'brand-soft': '#E3F1E9', // light green backgrounds
    'on-brand': '#FFFFFF', // text on a brand button
    danger: '#B0413E',
    'danger-soft': '#FBEAEA',
    gold: '#7A5A0E', // fair play, highlights (text)
    'gold-soft': '#FBF3E0',
  },
  dark: {
    canvas: '#111713',
    surface: '#18211B',
    line: '#2C3A31',
    ink: '#E4EBE6',
    'ink-muted': '#9AA9A0',
    brand: '#5CC48E',
    'brand-dark': '#7FD6A8', // lighter when pressed: on a dark page, "pressed" reads as brighter
    'brand-soft': '#1D3326',
    'on-brand': '#0D1F15',
    danger: '#E88A86',
    'danger-soft': '#3A1E1D',
    gold: '#E0B35C',
    'gold-soft': '#3A2E14',
  },
};

/** `#1F7A4D` → `31 122 77`: the channel format Tailwind needs to apply opacity (`bg-brand/50`). */
export function toRgbChannels(hex: string): string {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((start) => parseInt(value.slice(start, start + 2), 16)).join(' ');
}

/** The CSS variables of one scheme: `--color-canvas: 245 247 244`, ... */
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
