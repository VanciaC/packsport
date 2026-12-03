import { fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { ThemeProvider } from '@/shared/theme';

import { ToastProvider, useErrorToast } from './ToastProvider';

/** A button whose action answers with an error message, or null when it worked. */
function Action({ result }: { result: string | null }) {
  const setError = useErrorToast();
  return (
    <Pressable accessibilityRole="button" onPress={() => setError(result)}>
      <Text>Inviter</Text>
    </Pressable>
  );
}

async function renderAction(result: string | null) {
  await render(
    <ThemeProvider>
      <ToastProvider>
        <Action result={result} />
      </ToastProvider>
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByRole('button'));
}

test('an action that fails shows its error as a toast (#225)', async () => {
  await renderAction('Ce joueur est déjà invité.');

  expect(screen.getByText('Ce joueur est déjà invité.')).toBeTruthy();
});

test('an action that works shows nothing', async () => {
  await renderAction(null);

  expect(screen.queryByRole('alert')).toBeNull();
});
