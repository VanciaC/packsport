import { doneAction } from './doneAction';

describe('doneAction (#394)', () => {
  it('sends what is to do to the server under its key', () => {
    expect(doneAction('rate:m1')).toEqual({ kind: 'key', key: 'rate:m1' });
    expect(doneAction('stats:m1:B')).toEqual({ kind: 'key', key: 'stats:m1:B' });
    expect(doneAction('declarations:m1:1766160000000')).toEqual({
      kind: 'key',
      key: 'declarations:m1:1766160000000',
    });
  });

  it('marks what is only news as seen, where it already was', () => {
    expect(doneAction('seen:card')).toEqual({ kind: 'card' });
    expect(doneAction('seen:badges')).toEqual({ kind: 'badges' });
    expect(doneAction('seen:rewards')).toEqual({ kind: 'rewards' });
    expect(doneAction('seen:friends-accepted')).toEqual({ kind: 'friends-accepted' });
    expect(doneAction('seen:added:m1')).toEqual({ kind: 'match', what: 'added', matchId: 'm1' });
    expect(doneAction('seen:corrected:m1')).toEqual({
      kind: 'match',
      what: 'corrected',
      matchId: 'm1',
    });
  });

  it('refuses a seen key it does not know', () => {
    expect(() => doneAction('seen:nothing')).toThrow();
    expect(() => doneAction('seen:added')).toThrow();
  });
});
