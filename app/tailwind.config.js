/**
 * Tailwind theme of the player app, read by NativeWind: the same `className="..."` works on
 * web, iOS and Android. Colour names describe a role, not a shade, so screens never
 * hard-code a hex value.
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Pitch green: buttons, links, the player's own data.
        brand: {
          DEFAULT: '#1F7A4D',
          dark: '#155C39',
          soft: '#E3F1E9',
        },
        surface: '#FFFFFF',
        canvas: '#F5F7F4',
        ink: {
          DEFAULT: '#17211B',
          muted: '#57655C',
        },
        line: '#D6DED8',
        danger: '#B0413E',
        // Fair play stars and highlights.
        gold: '#C99A2E',
      },
    },
  },
  plugins: [],
};
