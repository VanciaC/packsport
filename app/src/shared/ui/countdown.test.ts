import { countdown } from './countdown';

describe('countdown', () => {
  const now = new Date('2026-12-01T12:00:00Z');

  test('hours left, calm', () => {
    expect(countdown('2026-12-04T11:30:00Z', now)).toEqual({
      left: '71 h',
      urgent: false,
      closed: false,
    });
  });

  test('under 12 h it is urgent, under an hour in minutes', () => {
    expect(countdown('2026-12-01T20:00:00Z', now).urgent).toBe(true);
    expect(countdown('2026-12-01T12:45:00Z', now)).toEqual({
      left: '45 min',
      urgent: true,
      closed: false,
    });
  });

  test('closed once the time is over', () => {
    expect(countdown('2026-12-01T11:00:00Z', now)).toEqual({
      left: '0 min',
      urgent: true,
      closed: true,
    });
  });
});
