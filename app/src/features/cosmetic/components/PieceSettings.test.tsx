import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/shared/theme';
import { DEFAULT_SETTINGS } from '@/shared/theme/cardArt';

import type { MyCardLook } from '../model/cardRewards';
import type { Category } from '../model/editor';
import { PieceSettings } from './PieceSettings';

const LOOK: MyCardLook = {
  background: 'CLASSIC',
  frame: 'GOLD',
  accent: 'CLASSIC',
  aura: 'CLASSIC',
  ratingShape: 'CLASSIC',
  ratingStyle: 'CLASSIC',
  ratingNumber: 'CLASSIC',
  settings: DEFAULT_SETTINGS,
};

async function renderSettings(category: Category, look: MyCardLook) {
  const onChange = jest.fn();
  await render(
    <ThemeProvider>
      <PieceSettings
        category={category}
        look={look}
        titles={[]}
        level="ALL"
        onLevel={jest.fn()}
        onChange={onChange}
      />
    </ThemeProvider>,
  );
  return onChange;
}

const dye = () => screen.getByRole('switch', { name: 'Colorer aussi le cadre' });

it('dyes the frame in the colour I chose (#336)', async () => {
  const onChange = await renderSettings('ACCENT', { ...LOOK, accent: 'RED' });
  await fireEvent.press(dye());
  expect(onChange).toHaveBeenCalledWith({ frameDyed: true });
});

it('asks for a colour first: without one there is nothing to dye the frame with', async () => {
  const settings = { ...DEFAULT_SETTINGS, frameDyed: true };
  const onChange = await renderSettings('ACCENT', { ...LOOK, settings });
  await fireEvent.press(dye());
  expect(onChange).not.toHaveBeenCalled();
  expect(dye()).not.toBeChecked();
  expect(screen.getByText('Choisis d’abord une couleur')).toBeTruthy();
});

it('hides how my rating moves (#336)', async () => {
  const onChange = await renderSettings('RATING', LOOK);
  await fireEvent.press(screen.getByRole('switch', { name: 'Évolution' }));
  expect(onChange).toHaveBeenCalledWith({ trend: false });
});

it('puts my photo where I want it (#338)', async () => {
  const onChange = await renderSettings('RATING', LOOK);
  expect(screen.getByRole('radio', { name: 'Photo à droite' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Photo au milieu' }));
  expect(onChange).toHaveBeenCalledWith({ layout: 'PHOTO_CENTER' });
});
