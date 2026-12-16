// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/**
 * Architecture rules of the app (see "Player app structure" in CLAUDE.md), checked by
 * `npm run lint` and the CI, like ModularityTest for the backend:
 *
 *   src/app/       routes only: map a URL to a feature's screen
 *   src/features/  one folder per feature, named after the backend modules;
 *                  each exposes its public API in index.ts
 *   src/shared/    API client, UI kit, config: knows no feature
 */
const architecture = {
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'import/no-restricted-paths': [
      'error',
      {
        zones: [
          {
            target: './src/shared',
            from: ['./src/features', './src/app'],
            message: 'shared/ knows no feature and no route: move this code into a feature.',
          },
          {
            target: './src/features',
            from: './src/app',
            message: 'Features never import routes: routes import features.',
          },
          {
            target: [
              './src/app/**',
              './src/features/*/screens/**',
              './src/features/*/components/**',
            ],
            from: './src/shared/api/client.ts',
            message:
              'Screens call the API through their feature hooks (features/<name>/api/), not directly.',
          },
        ],
      },
    ],
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            regex: '^@/features/[^/]+/.+',
            message:
              "Import another feature through its public API: '@/features/<name>'. Inside a feature, use relative paths.",
          },
          {
            regex: '^(\\.\\./){2,}',
            message:
              "'../../' leaves the feature: use '@/shared/...' or '@/features/<name>' instead.",
          },
        ],
      },
    ],
  },
};

/**
 * Colours come from the theme (src/shared/theme/palette.ts) through classes (`bg-canvas`) or
 * `useTheme().colors`: a hard-coded one would not follow dark mode.
 */
const themeColours = {
  files: ['src/**/*.{ts,tsx}'],
  ignores: ['src/shared/theme/**'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/^#[0-9A-Fa-f]{3,8}$/]',
        message: "Use a theme colour: a class like 'bg-brand', or useTheme().colors.brand.",
      },
      {
        selector:
          'Literal[value=/\\[#[0-9A-Fa-f]{3,8}\\]/], TemplateElement[value.raw=/\\[#[0-9A-Fa-f]{3,8}\\]/]',
        message: "No arbitrary colour like 'bg-[#123456]': add a token to the palette instead.",
      },
    ],
  },
};

/**
 * React Native Web does not write these in the page: a screen reader would never hear of them
 * (#338). The `aria-*` props work everywhere, phones included.
 */
const accessibility = {
  files: ['src/**/*.tsx'],
  rules: {
    'react/forbid-component-props': [
      'error',
      {
        forbid: [
          {
            propName: 'accessibilityState',
            message: 'Not read on the web: use aria-checked, aria-selected, aria-expanded...',
          },
          {
            propName: 'accessibilityValue',
            message: 'Not read on the web: use aria-valuenow, aria-valuemin, aria-valuemax...',
          },
        ],
      },
    ],
  },
};

module.exports = defineConfig([
  expoConfig,
  architecture,
  themeColours,
  accessibility,
  {
    ignores: ['dist/*'],
  },
]);
