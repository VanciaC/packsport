import { fireEvent, render, screen } from '@testing-library/react-native';

import { PlayerActions, StatBudget } from './StatEntry';

const budget = [
  { code: 'GOALS', used: 3, total: 10 },
  { code: 'ASSISTS', used: 0, total: 10 },
];
const labelOf = (code: string) => (code === 'GOALS' ? 'Buts' : 'Passes déc.');

describe('StatBudget', () => {
  it('is the switch between the stats on a phone, the picked one checked (#344)', async () => {
    const onSelect = jest.fn();
    await render(
      <StatBudget budget={budget} labelOf={labelOf} selected="GOALS" onSelect={onSelect} />,
    );
    expect(screen.getByRole('radio', { name: /Buts/, checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: /Passes déc\./, checked: false }));
    expect(onSelect).toHaveBeenCalledWith('ASSISTS');
  });

  it('only shows the budget without onSelect, as on a wide window', async () => {
    await render(<StatBudget budget={budget} labelOf={labelOf} />);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.getByText('Buts')).toBeTruthy();
  });
});

describe('PlayerActions', () => {
  it('asks the player, or says nobody knows (#373)', async () => {
    const onAsk = jest.fn();
    const onForget = jest.fn();
    await render(<PlayerActions player="Hugo" asking={false} onAsk={onAsk} onForget={onForget} />);
    await fireEvent.press(screen.getByLabelText('Demander ses stats à Hugo'));
    expect(onAsk).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByLabelText('Je sais plus pour Hugo'));
    expect(onForget).toHaveBeenCalledTimes(1);
  });

  it('does not offer to ask a player who cannot answer', async () => {
    await render(<PlayerActions player="Hugo" asking={false} onForget={jest.fn()} />);
    expect(screen.queryByLabelText('Demander ses stats à Hugo')).toBeNull();
  });

  it('says the request is sent in place of the button, once asked', async () => {
    await render(<PlayerActions player="Hugo" asked asking={false} onForget={jest.fn()} />);
    expect(screen.getByText('Demande envoyée')).toBeTruthy();
    expect(screen.queryByLabelText('Demander ses stats à Hugo')).toBeNull();
  });
});
