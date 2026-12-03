import { claimDeadline, claimPath } from './guestClaim';

describe('claimPath', () => {
  it('opens the claim page of a token', () => {
    expect(claimPath('aB3_x-Y9')).toBe('/claim/aB3_x-Y9');
  });

  it('keeps an odd token inside the path', () => {
    expect(claimPath('a/b')).toBe('/claim/a%2Fb');
  });
});

describe('claimDeadline', () => {
  it('gives the day and the month', () => {
    expect(claimDeadline('2026-12-10T12:00:00Z')).toBe('10 décembre');
  });

  it('is null without a valid date', () => {
    expect(claimDeadline(undefined)).toBeNull();
    expect(claimDeadline('not a date')).toBeNull();
  });
});
