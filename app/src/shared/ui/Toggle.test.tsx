import { fireEvent, render, screen } from '@testing-library/react-native';

import { Toggle, TogglePill } from './Toggle';

describe.each([
  ['the tile', Toggle],
  ['the pill', TogglePill],
])('%s', (_, Switch) => {
  it('is a switch that says its state, and turns with a tap anywhere on it', async () => {
    const onChange = jest.fn();
    await render(<Switch icon="pin" label="Mon poste" value={false} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('switch', { name: 'Mon poste', checked: false }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('does nothing while disabled', async () => {
    const onChange = jest.fn();
    await render(<Switch icon="pin" label="Mon poste" value onChange={onChange} disabled />);
    await fireEvent.press(screen.getByRole('switch', { checked: true }));
    expect(onChange).not.toHaveBeenCalled();
  });
});

it('says what it does under its name', async () => {
  await render(
    <Toggle icon="pin" label="Mon poste" detail="Sous ta note" value onChange={jest.fn()} />,
  );
  expect(screen.getByText('Sous ta note')).toBeTruthy();
});
