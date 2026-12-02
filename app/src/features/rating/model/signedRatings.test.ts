import { hasSignedBlock, signedRatingTitle, signedScoreRows } from './signedRatings';

describe('signedRatingTitle', () => {
  it('names the signer and their overall', () => {
    expect(signedRatingTitle({ raterName: 'Hugo', overall: 7.5 })).toBe('Hugo t’a donné 7.5');
  });

  it('keeps one decimal', () => {
    expect(signedRatingTitle({ raterName: 'Léa', overall: 8 })).toBe('Léa t’a donné 8.0');
  });
});

describe('signedScoreRows', () => {
  it('gives each category in French, in the order sent', () => {
    const rows = signedScoreRows({
      scores: [
        { code: 'SPEED', value: 7 },
        { code: 'FAIR_PLAY', value: 9.5 },
      ],
    });

    expect(rows).toEqual([
      { code: 'SPEED', name: 'Vitesse', short: 'VIT', value: '7.0' },
      { code: 'FAIR_PLAY', name: 'Fair-play', short: 'FP', value: '9.5' },
    ]);
  });

  it('is empty without scores', () => {
    expect(signedScoreRows({})).toEqual([]);
  });
});

describe('hasSignedBlock', () => {
  it('shows with a signed rating', () => {
    expect(hasSignedBlock({ signedRatings: [{ raterName: 'Hugo' }] })).toBe(true);
  });

  it('shows when an anonymous rating waits (RG-05), even without signed ones', () => {
    expect(hasSignedBlock({ signedRatings: [], anonymousWaiting: true })).toBe(true);
  });

  it('hides otherwise', () => {
    expect(hasSignedBlock({ signedRatings: [], anonymousWaiting: false })).toBe(false);
    expect(hasSignedBlock({})).toBe(false);
  });
});
