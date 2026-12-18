import { followUps } from './followUps';

describe('followUps (#349)', () => {
  it('counts the scores to answer and the matches waiting for my side’s stats', () => {
    expect(
      followUps([
        { canConfirmScore: true, statsToEnter: ['B'] },
        { canConfirmScore: false, statsToEnter: [] },
        { statsToEnter: ['A'] },
        {},
      ]),
    ).toEqual({ scoresToConfirm: 1, statsToEnter: 2 });
  });

  it('is nothing without matches', () => {
    expect(followUps([])).toEqual({ scoresToConfirm: 0, statsToEnter: 0 });
  });
});
