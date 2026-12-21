import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ThemeProvider } from '@/shared/theme';

import { WelcomeTour } from './WelcomeTour';

let mockOffer = true;
jest.mock('@/features/notification', () => ({ usePushOffer: () => mockOffer }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../api/useTip', () => ({ useTip: jest.fn() }));

async function openLastStep(steps: number) {
  const onClose = jest.fn();
  await render(
    <ThemeProvider>
      <WelcomeTour visible onClose={onClose} />
    </ThemeProvider>,
  );
  for (let step = 1; step < steps; step++) {
    await fireEvent.press(screen.getByLabelText('Suivant'));
  }
  return onClose;
}

beforeEach(() => {
  mockOffer = true;
  jest.mocked(router.push).mockClear();
});

test('the last step leads to the notifications in "Réglages" and ends the tour (#405)', async () => {
  const onClose = await openLastStep(5);
  await fireEvent.press(screen.getByLabelText('Activer les notifications'));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/profile',
    params: { focus: 'notifications', at: expect.any(String) },
  });
});

test('"Plus tard" only ends the tour', async () => {
  const onClose = await openLastStep(5);
  await fireEvent.press(screen.getByLabelText('Plus tard'));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(router.push).not.toHaveBeenCalled();
});

test('without notifications to offer, the tour ends on the badges', async () => {
  mockOffer = false;
  await openLastStep(4);
  expect(screen.getByLabelText('C’est parti')).toBeTruthy();
  expect(screen.queryByLabelText('Activer les notifications')).toBeNull();
});
