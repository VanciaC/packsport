import { vars } from 'nativewind';
import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useColorScheme, View, type StyleProp, type ViewStyle } from 'react-native';

import { type Colors, cssVariables, palette, type Scheme } from './palette';

type Theme = { scheme: Scheme; colors: Colors };

const ThemeContext = createContext<Theme>({ scheme: 'light', colors: palette.light });

/**
 * Follows the device's light or dark theme (Windows, Android, iOS), live: `useColorScheme`
 * re-renders when the player switches it. The CSS variables of the current scheme sit on the
 * root view, so every `bg-canvas` / `text-ink` below picks the right colour, on web and mobile.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const theme = useMemo(() => ({ scheme, colors: palette[scheme] }), [scheme]);
  const variables = useMemo(() => vars(cssVariables(palette[scheme])), [scheme]);

  return (
    <ThemeContext.Provider value={theme}>
      <View style={[{ flex: 1 }, variables]}>{children}</View>
    </ThemeContext.Provider>
  );
}

/**
 * The theme's CSS variables again, for what is drawn outside the root view (#45): on the web a
 * Modal is put at the end of the page, out of ThemeProvider's view, where `bg-surface` and the
 * other classes would find no colour.
 */
export function ThemeScope({
  children,
  scheme: forced,
  style,
}: {
  children: ReactNode;
  /** Always these colours, whatever the player's theme: a ceremony takes place at night (#315). */
  scheme?: Scheme;
  /** On its view, the one its neighbours on the page see: its place in front or behind. */
  style?: StyleProp<ViewStyle>;
}) {
  const current = useTheme();
  const scheme = forced ?? current.scheme;
  const variables = useMemo(() => vars(cssVariables(palette[scheme])), [scheme]);
  const theme = useMemo(() => ({ scheme, colors: palette[scheme] }), [scheme]);
  return (
    <ThemeContext.Provider value={theme}>
      <View style={[{ flex: 1 }, variables, style]}>{children}</View>
    </ThemeContext.Provider>
  );
}

/**
 * The current scheme and its colours, for the few props that take a raw colour instead of a
 * class: `<ActivityIndicator color={colors.brand} />`. Prefer classes everywhere else.
 */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}
