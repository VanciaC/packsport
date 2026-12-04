import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ThemeProvider } from '@/shared/theme';

import { PickList } from './PickList';

async function renderList() {
  await render(
    <ThemeProvider>
      <PickList label="Choisir parmi mes amis" count={12} header={<Text>Chercher</Text>}>
        <Text>Bob</Text>
      </PickList>
    </ThemeProvider>,
  );
}

test('the list is closed by default, behind a button that counts the people (#227)', async () => {
  await renderList();

  expect(screen.getByLabelText('Choisir parmi mes amis, 12')).toBeTruthy();
  expect(screen.queryByText('Bob')).toBeNull();
  expect(screen.queryByText('Chercher')).toBeNull();
});

test('a tap opens it: the search field, then the rows; another tap closes it', async () => {
  await renderList();
  const button = screen.getByLabelText('Choisir parmi mes amis, 12');

  await fireEvent.press(button);
  expect(screen.getByText('Chercher')).toBeTruthy();
  expect(screen.getByText('Bob')).toBeTruthy();

  await fireEvent.press(button);
  expect(screen.queryByText('Bob')).toBeNull();
});
