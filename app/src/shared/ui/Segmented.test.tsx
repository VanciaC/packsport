import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/shared/theme';

import { ScreenScrollContext, type ScreenScroll } from './screenScroll';
import { Segmented } from './Segmented';

test('holds the page steady before the choice changes what is under it', async () => {
  const calls: string[] = [];
  const page = { keepSteady: () => calls.push('hold') } as unknown as ScreenScroll;
  await render(
    <ThemeProvider>
      <ScreenScrollContext.Provider value={page}>
        <Segmented
          label="Ajouter"
          options={[
            { value: 'list', label: 'Mes potes' },
            { value: 'guest', label: 'Invité' },
          ]}
          value="list"
          onChange={(value) => calls.push(value)}
        />
      </ScreenScrollContext.Provider>
    </ThemeProvider>,
  );

  await fireEvent.press(screen.getByLabelText('Invité'));
  expect(calls).toEqual(['hold', 'guest']);

  // The option already chosen changes nothing: no need to hold.
  await fireEvent.press(screen.getByLabelText('Mes potes'));
  expect(calls).toEqual(['hold', 'guest', 'list']);
});
