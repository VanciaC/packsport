import { signedRatingTitle, signedScoreRows, signersLabel } from './signedRatings';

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

describe('signersLabel', () => {
  it('is null without a signer: no stack, no flip', () => {
    expect(signersLabel([])).toBeNull();
  });

  it('names one signer', () => {
    expect(signersLabel([{ raterName: 'Bob' }])).toBe('Signé par Bob');
  });

  it('joins two signers with "et"', () => {
    expect(signersLabel([{ raterName: 'Bob' }, { raterName: 'Chloé' }])).toBe(
      'Signé par Bob et Chloé',
    );
  });

  it('names the first two, then counts the others', () => {
    const four = [
      { raterName: 'Bob' },
      { raterName: 'Chloé' },
      { raterName: 'Dan' },
      { raterName: 'Eva' },
    ];
    expect(signersLabel(four)).toBe('Signé par Bob, Chloé +2');
    expect(signersLabel(four.slice(0, 3))).toBe('Signé par Bob, Chloé +1');
  });

  it('falls back on "Un joueur" without a name', () => {
    expect(signersLabel([{}])).toBe('Signé par Un joueur');
  });
});
