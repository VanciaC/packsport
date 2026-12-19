import {
  currentSession,
  onSessionChange,
  refresh,
  renewAccessToken,
  resetSessionForTests,
  startSession,
  validAccessToken,
} from './session';
import { clearRefreshToken, loadRefreshToken, saveRefreshToken } from './tokenStorage';

jest.mock('./tokenStorage', () => ({
  loadRefreshToken: jest.fn(),
  saveRefreshToken: jest.fn(),
  clearRefreshToken: jest.fn(),
}));

const NOW = 1_000_000;

function tokenResponse(access: string, refreshToken: string) {
  return { accessToken: access, refreshToken, expiresIn: 900, player: { id: 'player-1' } };
}

function mockFetch(...responses: { ok: boolean; body?: unknown }[]) {
  const fetchMock = jest.fn();
  responses.forEach(({ ok, body }) =>
    fetchMock.mockResolvedValueOnce({ ok, json: async () => body } as Response),
  );
  global.fetch = fetchMock;
  return fetchMock;
}

beforeEach(() => {
  resetSessionForTests();
  jest.mocked(loadRefreshToken).mockResolvedValue(null);
  jest.mocked(saveRefreshToken).mockReset();
  jest.mocked(clearRefreshToken).mockReset();
});

test('keeps using the access token while it is valid', async () => {
  const fetchMock = mockFetch();
  await startSession(tokenResponse('access-1', 'refresh-1'), NOW);

  // 15 minutes minus the 30-second margin.
  await expect(validAccessToken(NOW + 869_000)).resolves.toBe('access-1');
  expect(fetchMock).not.toHaveBeenCalled();
  expect(saveRefreshToken).toHaveBeenCalledWith('refresh-1');
});

test('refreshes the pair shortly before the access token expires', async () => {
  const fetchMock = mockFetch({ ok: true, body: tokenResponse('access-2', 'refresh-2') });
  await startSession(tokenResponse('access-1', 'refresh-1'), NOW);

  await expect(validAccessToken(NOW + 871_000)).resolves.toBe('access-2');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ refreshToken: 'refresh-1' });
  // The rotated refresh token replaces the used one.
  expect(saveRefreshToken).toHaveBeenLastCalledWith('refresh-2');
});

test('concurrent calls share one refresh, so the single-use token is never sent twice', async () => {
  const fetchMock = mockFetch({ ok: true, body: tokenResponse('access-2', 'refresh-2') });
  await startSession(tokenResponse('access-1', 'refresh-1'), NOW);
  const later = NOW + 900_000;

  const tokens = await Promise.all([
    validAccessToken(later),
    validAccessToken(later),
    validAccessToken(later),
  ]);

  expect(tokens).toEqual(['access-2', 'access-2', 'access-2']);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('restores the session from the stored refresh token at app start', async () => {
  jest.mocked(loadRefreshToken).mockResolvedValue('stored-refresh');
  const fetchMock = mockFetch({ ok: true, body: tokenResponse('access-1', 'refresh-2') });

  const tokens = await refresh(NOW);

  expect(tokens?.playerId).toBe('player-1');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ refreshToken: 'stored-refresh' });
});

test('stays logged out without a stored refresh token', async () => {
  const fetchMock = mockFetch();

  await expect(refresh(NOW)).resolves.toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('ends the session when the API refuses the refresh token', async () => {
  mockFetch({ ok: false });
  const changes: (string | null)[] = [];
  onSessionChange((tokens) => changes.push(tokens?.accessToken ?? null));
  await startSession(tokenResponse('access-1', 'refresh-1'), NOW);

  await expect(validAccessToken(NOW + 900_000)).resolves.toBeNull();
  expect(currentSession()).toBeNull();
  expect(clearRefreshToken).toHaveBeenCalled();
  expect(changes).toEqual(['access-1', null]);
});

test('keeps the session when the API cannot be reached', async () => {
  global.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed'));
  await startSession(tokenResponse('access-1', 'refresh-1'), NOW);

  await expect(validAccessToken(NOW + 900_000)).resolves.toBeNull();
  // Offline is not a logout: the next call tries again.
  expect(currentSession()?.refreshToken).toBe('refresh-1');
  expect(clearRefreshToken).not.toHaveBeenCalled();
});

test('uses the refresh token another tab stored, not the used one in memory', async () => {
  const fetchMock = mockFetch({ ok: true, body: tokenResponse('access-3', 'refresh-3') });
  await startSession(tokenResponse('access-1', 'refresh-1'), NOW);
  // Another tab refreshed: refresh-1 is used, refresh-2 is stored.
  jest.mocked(loadRefreshToken).mockResolvedValue('refresh-2');

  await expect(validAccessToken(NOW + 900_000)).resolves.toBe('access-3');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ refreshToken: 'refresh-2' });
});

test('renews an access token the API refused although it looked valid', async () => {
  const fetchMock = mockFetch({ ok: true, body: tokenResponse('access-2', 'refresh-2') });
  await startSession(tokenResponse('access-1', 'refresh-1'), NOW);

  await expect(renewAccessToken('access-1', NOW + 1_000)).resolves.toBe('access-2');
  // Another call refused with access-1 gets access-2 without a second refresh.
  await expect(renewAccessToken('access-1', NOW + 2_000)).resolves.toBe('access-2');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
