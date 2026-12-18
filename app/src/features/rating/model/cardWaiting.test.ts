import { MIN_RATERS, waitingRatersText } from './cardWaiting';

const match = { period: 'LAST_MATCH', periodStart: '2026-12-16T19:00:00Z' };

describe('waitingRatersText', () => {
  it('counts the raters still needed under three', () => {
    expect(waitingRatersText({ ...match, overall: null, ratedBy: 1 })).toEqual({
      title: 'Ta carte du 16 déc. se prépare',
      detail: '1 votant sur 3. Ta note s’affiche dès 3 votants.',
    });
    expect(waitingRatersText({ ...match, overall: null, ratedBy: 2 })?.detail).toBe(
      '2 votants sur 3. Ta note s’affiche dès 3 votants.',
    );
  });

  it('names the criteria when enough players rated but not every criterion', () => {
    expect(waitingRatersText({ ...match, overall: null, ratedBy: MIN_RATERS })?.detail).toBe(
      'Ta note s’affiche quand chaque critère a reçu 3 votes.',
    );
  });

  it('says nothing once the rating shows', () => {
    expect(waitingRatersText({ ...match, overall: 7.4, ratedBy: 3 })).toBeNull();
  });

  it('says nothing without a match, or over several matches', () => {
    expect(waitingRatersText({ period: 'LAST_MATCH', periodStart: null, ratedBy: 0 })).toBeNull();
    expect(waitingRatersText({ ...match, period: 'SEASON', overall: null, ratedBy: 1 })).toBeNull();
  });
});
