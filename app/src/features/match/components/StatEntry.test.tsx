import { fireEvent, render, screen } from '@testing-library/react-native';

import { PlayerActions, StatBudget, StatCounter } from './StatEntry';

const budget = [
  { code: 'GOALS', used: 3, total: 10 },
  { code: 'ASSISTS', used: 0, total: 10 },
];
const labelOf = (code: string) => (code === 'GOALS' ? 'Buts' : 'Passes déc.');

describe('StatBudget', () => {
  it('says what is given out of the goals of the side, for each stat', async () => {
    await render(<StatBudget budget={budget} labelOf={labelOf} />);
    expect(screen.getByText('Buts')).toBeTruthy();
    expect(screen.getByText('Passes déc.')).toBeTruthy();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });
});

describe('StatCounter', () => {
  it('counts one stat of one player, up to what is left', async () => {
    const onChange = jest.fn();
    await render(
      <StatCounter
        code="ASSISTS"
        label="Passes déc."
        player="Hugo"
        value={1}
        max={2}
        stacked
        onChange={onChange}
      />,
    );
    await fireEvent.press(screen.getByLabelText('Passes déc. de Hugo : un de plus'));
    expect(onChange).toHaveBeenCalledWith(2);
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
