import { followUps } from './followUps';

describe('followUps (#349)', () => {
  it('counts the scores to answer and the matches waiting for my side’s stats', () => {
    expect(
      followUps([
        { canConfirmScore: true, statsToEnter: ['B'], declarationsToAnswer: 2 },
        { canConfirmScore: false, statsToEnter: [] },
        { statsToEnter: ['A'], declarationsToAnswer: 1 },
        {},
      ]),
    ).toMatchObject({ scoresToConfirm: 1, statsToEnter: 2, declarationsToAnswer: 3 });
  });

  it('lists the matches asking for my stats, and those where they were corrected (#373)', () => {
    expect(
      followUps([
        { id: 'm1', statsAsked: true },
        { id: 'm2', statsAsked: false, statsCorrected: true },
        { id: 'm3', statsAsked: true, statsCorrected: true },
      ]),
    ).toMatchObject({ statsAsked: ['m1', 'm3'], statsCorrected: ['m2', 'm3'] });
  });

  it('lists the matches someone else put me in, until I open them', () => {
    expect(
      followUps([
        { id: 'm1', addedToSee: true },
        { id: 'm2', addedToSee: false },
        { addedToSee: true },
      ]),
    ).toMatchObject({ added: ['m1'] });
  });

  it('is nothing without matches', () => {
    expect(followUps([])).toEqual({
      scoresToConfirm: 0,
      statsToEnter: 0,
      declarationsToAnswer: 0,
      statsAsked: [],
      statsCorrected: [],
      added: [],
    });
  });
});
