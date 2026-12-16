import { fireEvent, render, screen } from '@testing-library/react-native';

import { Toggle } from './Toggle';

it('is a switch that says its state, and turns with a tap on its whole line', async () => {
  const onChange = jest.fn();
  await render(<Toggle label="Afficher mon poste" value={false} onChange={onChange} />);
  const line = screen.getByRole('switch', { name: 'Afficher mon poste', checked: false });
  await fireEvent.press(line);
  expect(onChange).toHaveBeenCalledWith(true);
});

it('does nothing while disabled', async () => {
  const onChange = jest.fn();
  await render(<Toggle label="Afficher mon poste" value onChange={onChange} disabled />);
  await fireEvent.press(screen.getByRole('switch', { checked: true }));
  expect(onChange).not.toHaveBeenCalled();
});
