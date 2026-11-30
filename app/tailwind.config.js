/**
 * Tailwind theme of the player app, read by NativeWind: the same `className="..."` works on
 * web, iOS and Android. Colour names describe a role, not a shade (`bg-canvas`, `text-ink`),
 * so screens never hard-code a hex value and switch to dark mode on their own.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  // The theme is driven by CSS variables (src/shared/theme), not by `dark:` classes. 'class'
  // rather than the default 'media' only because NativeWind throws with 'media' on the web.
  darkMode: 'class',
  theme: {
    extend: {
      // Each colour reads a variable set by ThemeProvider for the current light or dark scheme;
      // the values live in src/shared/theme/palette.ts. `<alpha-value>` keeps `bg-brand/50` working.
      colors: Object.fromEntries(
        [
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
        ].map((token) => [token, `rgb(var(--color-${token}) / <alpha-value>)`]),
      ),
    },
  },
  plugins: [],
};
