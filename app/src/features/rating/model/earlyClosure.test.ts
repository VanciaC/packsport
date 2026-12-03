import { closedEarly } from './earlyClosure';

const NOW = new Date('2026-12-03T20:00:00Z');
const open = { matchId: 'open', closesAt: '2026-12-05T20:00:00Z' };
const other = { matchId: 'other', closesAt: '2026-12-04T20:00:00Z' };
const expired = { matchId: 'expired', closesAt: '2026-12-03T19:00:00Z' };

describe('closedEarly', () => {
  it('finds a match that left the list before its deadline', () => {
    expect(closedEarly([open, other], [other], NOW)).toEqual([open]);
  });

  it('leaves out a match whose 72 hours are over', () => {
    expect(closedEarly([expired, other], [other], NOW)).toEqual([]);
  });

  it('finds nothing when no match left, or on the first load', () => {
    expect(closedEarly([open], [open], NOW)).toEqual([]);
    expect(closedEarly([], [open], NOW)).toEqual([]);
  });
});
