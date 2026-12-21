import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/shared/theme';

import { RateScreen } from './RateScreen';

const mockPush = jest.fn();
let mockParams: Record<string, string> = {};
let mockLeave: (() => void) | undefined;
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    router: { push: jest.fn() },
    useRouter: () => ({ push: mockPush }),
    useLocalSearchParams: () => mockParams,
    useIsFocused: () => true,
    usePathname: () => '/rate',
    // Focused all along; `mockLeave` runs what leaving the page runs.
    useFocusEffect: (effect: () => () => void) =>
      useEffect(() => {
        mockLeave = effect();
        return mockLeave;
      }, [effect]),
  };
});
const mockMatches = [{ matchId: 'm1', teammates: [], leftToRate: 0 }];
jest.mock('../api/useMatchesToRate', () => ({
  useMatchesToRate: () => ({ data: mockMatches, refetch: jest.fn() }),
  useRatePlayer: () => ({}),
  useSkipPlayer: () => ({}),
}));
jest.mock('../components/ManOfTheMatchVote', () => ({ ManOfTheMatchVote: () => null }));
jest.mock('@/features/account', () => ({ FirstTip: () => null, MyAvatarLink: () => null }));
jest.mock('@/features/sport', () => ({
  useSport: () => ({ data: { ratingCategories: [{ code: 'PACE', name: 'Vitesse' }] } }),
}));
jest.mock('@/features/team', () => ({
  TeamRatingPanel: () => null,
  useMatchTeamRatings: () => ({}),
}));
jest.mock('@/features/match', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    useMyMatches: () => ({
      data: [{ id: 'm1', mySide: 'B', canManage: ['A', 'B'], statsOpen: true }],
    }),
    MatchCard: ({ onPress }: { onPress: () => void }) => <Text onPress={onPress}>Carte m1</Text>,
  };
});

const show = () =>
  render(
    <ThemeProvider>
      <RateScreen />
    </ThemeProvider>,
  );

beforeEach(() => {
  mockParams = {};
  mockPush.mockClear();
});

test('a single match does not open by itself, and the arrow goes back to the list', async () => {
  await show();
  await fireEvent.press(screen.getByText('Carte m1'));
  expect(screen.queryByText('Carte m1')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Retour aux matchs'));
  expect(screen.getByText('Carte m1')).toBeTruthy();
});

test('a match opened by a link goes back to the list too', async () => {
  mockParams = { match: 'm1', at: '1' };
  await show();
  expect(screen.queryByText('Carte m1')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Retour aux matchs'));
  expect(screen.getByText('Carte m1')).toBeTruthy();
});

test('leaving the page closes the match', async () => {
  mockParams = { match: 'm1', at: '1' };
  await show();
  await act(async () => mockLeave?.());
  expect(screen.getByText('Carte m1')).toBeTruthy();
});

test('while the stats are open, a button leads to those of my side', async () => {
  mockParams = { match: 'm1', at: '1' };
  await show();
  await fireEvent.press(screen.getByLabelText('Compléter les stats'));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/match',
    params: { id: 'm1', focus: 'stats-B', at: expect.any(String) },
  });
});
