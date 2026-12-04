import { fireEvent, render, screen } from '@testing-library/react-native';

import type { components } from '@/shared/api/schema';
import { ThemeProvider } from '@/shared/theme';

import { SignedCard } from './SignedCard';

type PlayerCard = components['schemas']['PlayerCardResponse'];

const CARD: PlayerCard = {
  displayName: 'Alice',
  overallValue: 5,
  categories: [],
  signedRatings: [
    { raterId: 'b', raterName: 'Bob', overall: 7.5, scores: [{ code: 'SPEED', value: 7 }] },
    { raterId: 'c', raterName: 'Chloé', overall: 6, scores: [] },
    { raterId: 'd', raterName: 'Dan', overall: 5, scores: [] },
  ],
};

async function renderCard(card: PlayerCard) {
  await render(
    <ThemeProvider>
      <SignedCard card={card} />
    </ThemeProvider>,
  );
}

test('the front names the signers and turns the card over (#222)', async () => {
  await renderCard(CARD);

  await fireEvent.press(
    screen.getByLabelText('Signé par Bob, Chloé +1. Retourner la carte pour voir leurs notes'),
  );

  expect(screen.getByText('Notes signées')).toBeTruthy();
  expect(screen.getByLabelText('Bob t’a donné 7.5. Vitesse 7.0')).toBeTruthy();
});

test('without a signed rating: no bar, no back', async () => {
  await renderCard({ ...CARD, signedRatings: [] });

  expect(screen.queryByText(/Signé par/)).toBeNull();
  expect(screen.queryByText('Notes signées')).toBeNull();
});
