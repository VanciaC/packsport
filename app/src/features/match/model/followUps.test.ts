import { followUpCount, followUps } from './followUps';

describe('followUps (#349)', () => {
  it('lists the scores to answer and the matches waiting for my side’s stats (#393)', () => {
    const waiting = followUps([
      {
        id: 'm1',
        playedAt: '2026-12-10T19:00:00Z',
        canConfirmScore: true,
        statsToEnter: ['B'],
        declarationsToAnswer: 2,
      },
      { id: 'm2', canConfirmScore: false, statsToEnter: [] },
      { id: 'm3', statsToEnter: ['A', 'B'], declarationsToAnswer: 1 },
      {},
    ]);
    expect(waiting.scoresToConfirm).toEqual([{ id: 'm1', playedAt: '2026-12-10T19:00:00Z' }]);
    expect(waiting.statsToEnter).toEqual([
      { id: 'm1', playedAt: '2026-12-10T19:00:00Z', side: 'B' },
      { id: 'm3', side: 'A' },
    ]);
    expect(waiting.declarationsToAnswer).toEqual([
      { id: 'm1', playedAt: '2026-12-10T19:00:00Z', count: 2 },
      { id: 'm3', count: 1 },
    ]);
  });

  it('lists the matches asking for my stats, and those where they were corrected (#373)', () => {
    const waiting = followUps([
      { id: 'm1', statsAsked: true },
      { id: 'm2', statsAsked: false, statsCorrected: true },
      { id: 'm3', statsAsked: true, statsCorrected: true },
    ]);
    expect(waiting.statsAsked.map((match) => match.id)).toEqual(['m1', 'm3']);
    expect(waiting.statsCorrected.map((match) => match.id)).toEqual(['m2', 'm3']);
  });

  it('lists the matches someone else put me in, until I open them', () => {
    expect(
      followUps([
        { id: 'm1', addedToSee: true },
        { id: 'm2', addedToSee: false },
        { addedToSee: true },
      ]).added,
    ).toEqual([{ id: 'm1' }]);
  });

  it('is nothing without matches', () => {
    expect(followUps([])).toEqual({
      scoresToConfirm: [],
      statsToEnter: [],
      declarationsToAnswer: [],
      statsAsked: [],
      statsCorrected: [],
      added: [],
    });
  });
});

describe('followUpCount', () => {
  it('counts each answer, every declaration on its own', () => {
    expect(
      followUpCount(
        followUps([
          { id: 'm1', canConfirmScore: true, statsToEnter: ['A'], declarationsToAnswer: 3 },
          { id: 'm2', statsAsked: true, addedToSee: true },
        ]),
      ),
    ).toBe(7);
  });
});
