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

type Props = Parameters<typeof PackCard>[0];

async function renderCard(card: PlayerCard, best?: Props['best'], followUp?: Props['followUp']) {
  await render(
    <ThemeProvider>
      <PackCard card={card} best={best} followUp={followUp} />
    </ThemeProvider>,
  );
}

const BEST: NonNullable<Props['best']> = {
  matchId: 'm1',
  day: '26',
  month: 'nov',
  year: '2026',
  place: 'UrbanSoccer Lyon',
  chips: ['Victoire 5 – 3', '2 buts'],
  rating: '7.9',
  spoken:
    'Ton meilleur match : le 26 nov 2026, à UrbanSoccer Lyon, Victoire 5 – 3, 2 buts, 7.9 de moyenne. Ouvre ta carte de ce match',
};

test('the front: the overall with its trend, the best rating starred (#281)', async () => {
  await renderCard(CARD);

  expect(screen.getByLabelText('Note globale : 7.1, 0.3 de mieux qu’il y a 30 jours')).toBeTruthy();
  // The legend at the foot says what the band compares.
  expect(screen.getByText('de mieux qu’il y a 30 jours')).toBeTruthy();
  expect(screen.getByLabelText('Vitesse : 7.8 sur 10, meilleure note')).toBeTruthy();
  expect(screen.getByLabelText('Défense : 6.1 sur 10')).toBeTruthy();
});

test('a player can hide how their rating moves, on the card and in what is read out (#336)', async () => {
  await renderCard({ ...CARD, look: { settings: { trend: false } } });

  expect(screen.getByLabelText('Note globale : 7.1')).toBeTruthy();
  expect(screen.queryByText('de mieux qu’il y a 30 jours')).toBeNull();
});

test('the strong foot is next to the handle, the position on its own (#336)', async () => {
  await renderCard({ ...CARD, handle: 'Alice#DPA', position: 'DEFENDER', strongFoot: 'LEFT' });

  expect(screen.getByText('@Alice#DPA')).toBeTruthy();
  expect(screen.getByText(/· Pied gauche/)).toBeTruthy();
  expect(screen.getByText('Défenseur')).toBeTruthy();
});

test('the back: fair-play, voters, signers, anonymous votes and the best match', async () => {
  await renderCard(CARD, BEST);

  await fireEvent.press(screen.getByLabelText('Touche ou glisse pour retourner'));

  expect(screen.getByLabelText('Fair-play : 5.3')).toBeTruthy();
  expect(screen.getByLabelText('Votants : 11')).toBeTruthy();
  expect(screen.getByLabelText('Bob t’a donné 7.5. Vitesse 7.0')).toBeTruthy();
  expect(screen.getByText('Avis du vestiaire')).toBeTruthy();
  expect(screen.getByText('+ 9 votes anonymes')).toBeTruthy();
  // The best match is a ticket: the day with its year, the place in full, the chips.
  expect(screen.getByLabelText(BEST.spoken)).toBeTruthy();
  expect(screen.getByText('2026')).toBeTruthy();
  expect(screen.getByText('UrbanSoccer Lyon')).toBeTruthy();
  expect(screen.getByText('2 buts')).toBeTruthy();
  expect(screen.getByText('Carte du match')).toBeTruthy();
});

test('over a period, the back follows the player up instead of the signers (US-36)', async () => {
  await renderCard({ ...CARD, signedRatings: [] }, null, {
    against: 'face aux 30 jours d’avant',
    remarks: [
      {
        kind: 'progress',
        label: 'Progrès',
        figure: '+0.6',
        title: 'Ta passe progresse',
        body: 'Continue.',
        spoken: 'Progrès, +0.6 : Ta passe progresse. Continue.',
      },
    ],
    empty: { title: 'x', body: 'y' },
  });

  await fireEvent.press(screen.getByLabelText('Touche ou glisse pour retourner'));

  expect(screen.getByText('Mon suivi')).toBeTruthy();
  expect(screen.getByText('Face aux 30 jours d’avant')).toBeTruthy();
  expect(screen.getByLabelText('Progrès, +0.6 : Ta passe progresse. Continue.')).toBeTruthy();
  expect(screen.queryByText(/Les notes sont anonymes/)).toBeNull();
});

test('without enough to say, the follow-up says it is coming', async () => {
  await renderCard({ ...CARD, signedRatings: [] }, null, {
    against: 'x',
    remarks: [],
    empty: { title: 'Ton suivi arrive bientôt', body: 'Encore quelques matchs.' },
  });

  await fireEvent.press(screen.getByLabelText('Touche ou glisse pour retourner'));

  expect(screen.getByText('Ton suivi arrive bientôt')).toBeTruthy();
});

test('without a signed rating, the back says ratings are anonymous', async () => {
  await renderCard({ ...CARD, signedRatings: [] });

  await fireEvent.press(screen.getByLabelText('Touche ou glisse pour retourner'));

  expect(screen.queryByText('Avis du vestiaire')).toBeNull();
  expect(screen.getByText(/Les notes sont anonymes/)).toBeTruthy();
});

test('one match: the signers and the follow-up behind two tabs, the signers first', async () => {
  await renderCard({ ...CARD, period: 'LAST_MATCH' }, null, {
    against: 'face à ton match d’avant',
    remarks: [
      {
        kind: 'work',
        label: 'À travailler',
        figure: '-0.6',
        title: 'Ta défense a baissé',
        body: 'Reste entre le ballon et ton but.',
        spoken: 'À travailler, -0.6 : Ta défense a baissé. Reste entre le ballon et ton but.',
      },
    ],
    empty: { title: 'x', body: 'y' },
  });

  await fireEvent.press(screen.getByLabelText('Touche ou glisse pour retourner'));

  expect(screen.getByRole('tab', { name: 'Avis du vestiaire, 2 signées' })).toBeTruthy();
  expect(screen.getByLabelText('Bob t’a donné 7.5. Vitesse 7.0')).toBeTruthy();
  expect(screen.queryByText('Ta défense a baissé')).toBeNull();

  await fireEvent.press(screen.getByRole('tab', { name: 'Mon suivi' }));

  expect(screen.getByText('Face à ton match d’avant')).toBeTruthy();
  expect(screen.getByText('Ta défense a baissé')).toBeTruthy();
  expect(screen.queryByLabelText('Bob t’a donné 7.5. Vitesse 7.0')).toBeNull();
});
