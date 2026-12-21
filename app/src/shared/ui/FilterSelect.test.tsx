import { fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/shared/theme';

import { FilterSelect } from './FilterSelect';

const options = [
  { value: 'all', label: 'Tous les lieux', detail: '7' },
  { value: 'five', label: 'Le Five, Créteil', detail: '4' },
  { value: 'urban', label: 'UrbanSoccer Lyon', detail: '3' },
];

async function open(value = 'all') {
  const onChange = jest.fn();
  await render(
    <ThemeProvider>
      <FilterSelect
        label="Lieu"
        icon="pin"
        options={options}
        value={value}
        allValue="all"
        searchPlaceholder="Chercher un lieu"
        onChange={onChange}
      />
    </ThemeProvider>,
  );
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: /^Lieu : / }));
  return onChange;
}

test('closed, it says what is chosen; open, the chosen row is checked', async () => {
  await open('five');
  expect(screen.getByLabelText('Lieu : Le Five, Créteil')).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'Le Five, Créteil, 4', checked: true })).toBeTruthy();
});

test('the search narrows the list, and a pick closes the window', async () => {
  const onChange = await open();
  await fireEvent.changeText(screen.getByLabelText('Chercher un lieu'), 'creteil');
  expect(screen.getAllByRole('radio')).toHaveLength(1);
  await fireEvent.press(screen.getByRole('radio', { name: /Créteil/ }));
  expect(onChange).toHaveBeenCalledWith('five');
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
});

test('a search without result says so', async () => {
  await open();
  await fireEvent.changeText(screen.getByLabelText('Chercher un lieu'), 'xyz');
  expect(screen.getByText('Aucun résultat pour « xyz ».')).toBeTruthy();
});
