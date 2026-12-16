import { render, screen } from '@testing-library/react-native';

import { useMiniCards } from '../api/useMiniCards';
import { MiniCards } from './MiniCards';

jest.mock('../api/useMiniCards', () => ({ useMiniCards: jest.fn() }));
jest.mock('./CardSample', () => ({ CardSample: () => null }));

const answer = (value: object) => jest.mocked(useMiniCards).mockReturnValue(value as never);
const players = [
  { id: 'a', displayName: 'Alice' },
  { id: 'g', displayName: 'Max', guest: true },
];

describe('MiniCards', () => {
  it('opens the profile of a player, and gives a guest a plain place', async () => {
    answer({ data: { a: { playerId: 'a', look: {}, overallValue: 7 } } });
    await render(<MiniCards players={players} everyone={players} label="Les cartes" />);

    expect(useMiniCards).toHaveBeenCalledWith(['a'], 'FOOTBALL');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByText('Max')).toBeTruthy();
    expect(screen.getByText('Sans l’app')).toBeTruthy();
  });

  it('shows nothing when the cards cannot be read', async () => {
    answer({ isError: true });
    await render(<MiniCards players={players} everyone={players} label="Les cartes" />);

    expect(screen.queryByText('Alice')).toBeNull();
  });
});
