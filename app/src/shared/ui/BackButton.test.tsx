import { router } from 'expo-router';

import { goBack } from './BackButton';

jest.mock('expo-router', () => ({
  router: { canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

const mocked = router as jest.Mocked<typeof router>;

describe('goBack (#224)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns to the page the player came from', () => {
    mocked.canGoBack.mockReturnValue(true);
    goBack('/matches');
    expect(mocked.back).toHaveBeenCalled();
    expect(mocked.replace).not.toHaveBeenCalled();
  });

  it('opens the parent page when the page was opened directly', () => {
    mocked.canGoBack.mockReturnValue(false);
    goBack('/matches');
    expect(mocked.replace).toHaveBeenCalledWith('/matches');
    expect(mocked.back).not.toHaveBeenCalled();
  });
});
