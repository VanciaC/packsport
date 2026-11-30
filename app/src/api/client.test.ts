import { problemDetail } from './client';

jest.mock('@/auth/session', () => ({ validAccessToken: jest.fn() }));

test('reads the message of a problem detail', () => {
  expect(problemDetail({ title: 'Bad Request', detail: 'Missing categories: [FAIR_PLAY]' })).toBe(
    'Missing categories: [FAIR_PLAY]',
  );
});

test('ignores anything else', () => {
  expect(problemDetail(undefined)).toBeUndefined();
  expect(problemDetail('Bad Request')).toBeUndefined();
  expect(problemDetail({ detail: 42 })).toBeUndefined();
});
