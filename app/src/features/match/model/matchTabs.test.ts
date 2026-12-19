import { firstTab, focusTab, isUpcoming, kickoffIn, sentToShow, splitMatches } from './matchTabs';

const now = new Date(2026, 11, 15, 12, 0);
const at = (day: number, hour = 19) => new Date(2026, 11, day, hour).toISOString();

describe('isUpcoming', () => {
  it('is over at kickoff', () => {
    expect(isUpcoming({ playedAt: at(15, 13) }, now)).toBe(true);
    expect(isUpcoming({ playedAt: now.toISOString() }, now)).toBe(false);
    expect(isUpcoming({ playedAt: null }, now)).toBe(false);
  });
});

describe('splitMatches', () => {
  it('puts the matches to come soonest first, and keeps the order of the others', () => {
    const [far, soon, last, old] = [22, 16, 14, 8].map((day) => ({ playedAt: at(day) }));

    expect(splitMatches([far!, soon!, last!, old!], now)).toEqual({
      upcoming: [soon, far],
      played: [last, old],
    });
  });
});

describe('sentToShow', () => {
  const none = new Set<string>();

  it('hides every challenge whose date has passed, whatever became of it', () => {
    const past = ['EXPIRED', 'DECLINED', 'ACCEPTED'].map((status) => ({
      status,
      playedAt: at(14),
    }));

    expect(sentToShow(past, none, now)).toEqual([]);
  });

  it('keeps the ones waiting or declined for a date to come', () => {
    const sent = ['PENDING', 'DECLINED'].map((status) => ({ status, playedAt: at(20) }));

    expect(sentToShow(sent, none, now)).toEqual(sent);
  });

  it('leaves an accepted one to its match, unless the player is not in it', () => {
    const accepted = { status: 'ACCEPTED', playedAt: at(20), matchId: 'm1' };

    expect(sentToShow([accepted], new Set(['m1']), now)).toEqual([]);
    expect(sentToShow([accepted], none, now)).toEqual([accepted]);
  });
});

describe('focusTab', () => {
  it('opens the tab that holds the section', () => {
    expect(focusTab('challenges', [])).toBe('upcoming');
    expect(focusTab('opponent-requests', [])).toBe('played');
    expect(focusTab('score-contests', [])).toBe('played');
    expect(focusTab('follow-ups', [])).toBe('played');
    expect(focusTab(undefined, [])).toBeNull();
  });

  it('opens the invitations where they are, the ones to come first', () => {
    expect(focusTab('match-invitations', [{ played: true }])).toBe('played');
    expect(focusTab('match-invitations', [{ played: true }, { played: false }])).toBe('upcoming');
  });

  it('opens the tab of the one row a link is about (#393)', () => {
    expect(focusTab('challenge-c1', [])).toBe('upcoming');
    expect(focusTab('opponent-request-m1', [])).toBe('played');
    const invitations = [
      { matchId: 'm1', played: true },
      { matchId: 'm2', played: false },
    ];
    expect(focusTab('match-invitation-m1', invitations)).toBe('played');
    expect(focusTab('match-invitation-m2', invitations)).toBe('upcoming');
    // Answered since: the matches to come.
    expect(focusTab('match-invitation-m3', invitations)).toBe('upcoming');
  });
});

describe('firstTab', () => {
  it('goes where an answer is waited for, then to the matches to come', () => {
    expect(firstTab({ toAnswer: { upcoming: 1, played: 1 }, upcoming: 0 })).toBe('upcoming');
    expect(firstTab({ toAnswer: { upcoming: 0, played: 1 }, upcoming: 2 })).toBe('played');
    expect(firstTab({ toAnswer: { upcoming: 0, played: 0 }, upcoming: 2 })).toBe('upcoming');
    expect(firstTab({ toAnswer: { upcoming: 0, played: 0 }, upcoming: 0 })).toBe('played');
  });
});

describe('kickoffIn', () => {
  it('counts calendar days', () => {
    expect(kickoffIn(at(15, 23), now)).toBe('Aujourd’hui');
    expect(kickoffIn(at(16, 1), now)).toBe('Demain');
    expect(kickoffIn(at(22), now)).toBe('Dans 7 jours');
  });
});
