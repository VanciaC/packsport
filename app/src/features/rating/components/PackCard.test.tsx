import { fireEvent, render, screen } from '@testing-library/react-native';

import type { components } from '@/shared/api/schema';
import { ThemeProvider } from '@/shared/theme';

import { PackCard } from './PackCard';

type PlayerCard = components['schemas']['PlayerCardResponse'];

const CARD: PlayerCard = {
  displayName: 'Alice',
  overallValue: 7.1,
  overallChange: 0.3,
  ratedBy: 11,
  matchesRated: 6,
  fairPlay: { value: 5.3 },
  categories: [
    { code: 'SPEED', value: 7.8, shown: true, raterCount: 3 },
    { code: 'DEFENDING', value: 6.1, shown: true, raterCount: 3 },
  ],
  signedRatings: [
    { raterId: 'b', raterName: 'Bob', overall: 7.5, scores: [{ code: 'SPEED', value: 7 }] },
    { raterId: 'c', raterName: 'Chloé', overall: 6, scores: [] },
  ],
};

async function renderCard(card: PlayerCard, best?: Parameters<typeof PackCard>[0]['best']) {
  await render(
    <ThemeProvider>
      <PackCard card={card} best={best} />
    </ThemeProvider>,
  );
}

test('the front: the overall with its trend, the best rating starred (#281)', async () => {
  await renderCard(CARD);

  expect(screen.getByLabelText('Note globale : 7.1, 0.3 de mieux qu’il y a 30 jours')).toBeTruthy();
  // The legend at the foot says what the badge compares.
  expect(screen.getByText('de mieux qu’il y a 30 jours')).toBeTruthy();
  expect(screen.getByLabelText('Vitesse : 7.8 sur 10, meilleure note')).toBeTruthy();
  expect(screen.getByLabelText('Défense : 6.1 sur 10')).toBeTruthy();
});

test('the back: fair-play, voters, signers, anonymous votes and the best match', async () => {
  await renderCard(CARD, {
    matchId: 'm1',
    line: '26 nov. · UrbanSoccer Lyon · 7.9 de moyenne',
    spoken: 'Ton meilleur match : le 26 nov., à UrbanSoccer Lyon, 7.9 de moyenne',
  });

  await fireEvent.press(screen.getByLabelText('Touche ou glisse pour retourner'));

  expect(screen.getByLabelText('Fair-play : 5.3')).toBeTruthy();
  expect(screen.getByLabelText('Votants : 11')).toBeTruthy();
  expect(screen.getByLabelText('Bob t’a donné 7.5. Vitesse 7.0')).toBeTruthy();
  expect(screen.getByText('Ils ont signé')).toBeTruthy();
  expect(screen.getByText('+ 9 votes anonymes')).toBeTruthy();
  expect(screen.getByText('26 nov. · UrbanSoccer Lyon · 7.9 de moyenne')).toBeTruthy();
});

test('without a signed rating, the back says ratings are anonymous', async () => {
  await renderCard({ ...CARD, signedRatings: [] });

  await fireEvent.press(screen.getByLabelText('Touche ou glisse pour retourner'));

  expect(screen.queryByText('Ils ont signé')).toBeNull();
  expect(screen.getByText(/Les notes sont anonymes/)).toBeTruthy();
});
