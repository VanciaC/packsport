import { render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { Text } from 'react-native';

import { palette } from './palette';
import { ThemeProvider, useTheme } from './ThemeProvider';

function ShowTheme() {
  const { scheme, colors } = useTheme();
  return <Text>{`${scheme} ${colors.canvas}`}</Text>;
}

/** Testing Library 14 renders asynchronously (React 19): always await it. */
async function renderWithSystemScheme(scheme: 'light' | 'dark' | null) {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(scheme);
  await render(
    <ThemeProvider>
      <ShowTheme />
    </ThemeProvider>,
  );
}

afterEach(() => jest.restoreAllMocks());

test('follows a dark system theme', async () => {
  await renderWithSystemScheme('dark');

  expect(screen.getByText(`dark ${palette.dark.canvas}`)).toBeTruthy();
});

test('follows a light system theme', async () => {
  await renderWithSystemScheme('light');

  expect(screen.getByText(`light ${palette.light.canvas}`)).toBeTruthy();
});

test('falls back to light when the system gives no preference', async () => {
  await renderWithSystemScheme(null);

  expect(screen.getByText(`light ${palette.light.canvas}`)).toBeTruthy();
});
