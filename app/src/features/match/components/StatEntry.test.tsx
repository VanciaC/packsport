import { fireEvent, render, screen } from '@testing-library/react-native';

import { StatBudget } from './StatEntry';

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
