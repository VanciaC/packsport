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
        ].map((token) => [token, `rgb(var(--color-${token}) / <alpha-value>)`]),
      ),
      // Body text a touch larger than Tailwind's 12 / 14 px, easier to read without zooming;
      // the titles (text-base and up, in Barlow Condensed) keep their size, so layouts hold.
      fontSize: {
        xs: ['13px', '17px'],
        sm: ['15px', '21px'],
      },
      // One family per weight: on Android and iOS a custom font has no bold of its own, so
      // `font-bold` on Inter would fall back to a fake bold. Loaded in src/shared/theme/fonts.ts.
      fontFamily: {
        body: ['Inter_400Regular'],
        'body-medium': ['Inter_500Medium'],
        'body-semibold': ['Inter_600SemiBold'],
        'body-bold': ['Inter_700Bold'],
        // Barlow Condensed: numbers, titles and player names, like shirt numbers.
        display: ['BarlowCondensed_800ExtraBold'],
        'display-bold': ['BarlowCondensed_700Bold'],
      },
    },
  },
  plugins: [],
};
