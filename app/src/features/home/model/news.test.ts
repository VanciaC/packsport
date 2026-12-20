import { newsOf } from '@/shared/ui';
import { targetUrl } from '@/shared/links';

import { homeNews, type NewsInput } from './news';

const nothing: NewsInput = {
  toRate: [],
  mySex: 'MAN',
  cardNews: null,
  badgeNews: null,
  rewardNews: null,
  matchInvitations: [],
  challengesReceived: [],
  opponentRequests: [],
  scoreContests: [],
  teamInvitations: [],
  friendRequests: [],
};

// Noon UTC: the same day in every time zone the tests run in.
const DEC_10 = '2026-12-10T12:00:00Z';
const DEC_12 = '2026-12-12T12:00:00Z';

/** Each row's key and the URL it opens. */
const links = (input: NewsInput) =>
  homeNews(input).map((item) => [item.key, targetUrl(item.target)]);

describe('homeNews (#221)', () => {
  it('is empty when nothing is new: the screen says "Rien à signaler"', () => {
    expect(homeNews(nothing)).toEqual([]);
  });

  it('lists only what waits, rating first', () => {
    const items = homeNews({
      ...nothing,
      toRate: [{ matchId: 'm1', left: 3, sexes: ['MAN', 'MAN', 'WOMAN'] }],
      cardNews: 'nouvelle carte',
      challengesReceived: ['c1'],
      matchInvitations: ['m2', 'm3'],
      teamInvitations: ['t1'],
      friendRequests: ['p1', 'p2'],
    });
    expect(items.map((item) => item.key)).toEqual([
      'rate:m1',
      'card',
      'challenges',
      'match-invitations',
      'team-invitations',
      'friends',
    ]);
    expect(items[0]).toMatchObject({ detail: '3 joueurs attendent ta note', badge: 3 });
    expect(items[1].label).toBe('Nouvelle carte dispo !');
    expect(items[2]).toMatchObject({
      label: 'Une équipe te défie',
      detail: '1 défi à accepter ou refuser',
    });
    expect(items[3].detail).toBe('2 invitations à un match');
  });

  it('new ratings without a new card still show', () => {
    expect(homeNews({ ...nothing, cardNews: 'nouvelles notes' })[0].label).toBe(
      'Nouvelles notes !',
    );
  });

  it('agrees with the sexes (#183)', () => {
    const items = homeNews({
      ...nothing,
      mySex: 'WOMAN',
      toRate: [{ matchId: 'm1', left: 1, sexes: ['WOMAN'] }],
      matchInvitations: ['m2'],
    });
    expect(items[0]).toMatchObject({
      label: 'Noter mes coéquipières',
      detail: '1 joueuse attend ta note',
    });
    expect(items[1].label).toBe('Invitée à un match');
  });
});

describe('the exact place of each row (#393)', () => {
  it('rating opens "Noter" at each match, one row per match, its day first', () => {
    const items = homeNews({
      ...nothing,
      toRate: [
        { matchId: 'm1', playedAt: DEC_12, left: 2, sexes: ['MAN', 'MAN'] },
        { matchId: 'm2', playedAt: DEC_10, left: 1, sexes: ['WOMAN'] },
      ],
    });
    expect(items.map((item) => targetUrl(item.target))).toEqual([
      '/rate?match=m1',
      '/rate?match=m2',
    ]);
    expect(items[0].detail).toBe('sam. 12 déc. · 2 joueurs attendent ta note');
    expect(items[1]).toMatchObject({
      label: 'Noter mes coéquipières',
      detail: 'jeu. 10 déc. · 1 joueuse attend ta note',
      badge: 1,
    });
  });

  it('scores open each match at its score: contested first, then to confirm', () => {
    expect(
      links({
        ...nothing,
        scoreContests: [{ id: 'm1', playedAt: DEC_10 }],
        scoresToConfirm: [{ id: 'm2' }, { id: 'm3' }],
      }),
    ).toEqual([
      ['score-contest:m1', '/match?id=m1&focus=score'],
      ['score-to-confirm:m2', '/match?id=m2&focus=score'],
      ['score-to-confirm:m3', '/match?id=m3&focus=score'],
    ]);
  });

  it('stats to enter open the match at the side’s sheet, declarations at the first one', () => {
    const items = homeNews({
      ...nothing,
      statsToEnter: [{ id: 'm1', playedAt: DEC_10, side: 'B' }],
      declarationsToAnswer: [{ id: 'm2', count: 2 }],
    });
    expect(items.map((item) => targetUrl(item.target))).toEqual([
      '/match?id=m1&focus=stats-B',
      '/match?id=m2&focus=declarations',
    ]);
    expect(items[0]).toMatchObject({
      label: 'Saisis les stats de ton équipe',
      detail: 'jeu. 10 déc. · Les buts et les passes décisives',
      badge: 0,
    });
    expect(items[1]).toMatchObject({
      label: 'Des stats à valider',
      detail: '2 déclarations de tes joueurs',
      badge: 2,
    });
  });

  it('my stats asked or corrected open each match at my stats (#373)', () => {
    expect(
      links({
        ...nothing,
        statsAsked: [{ id: 'm1' }, { id: 'm2' }],
        statsCorrected: [{ id: 'm3' }],
      }),
    ).toEqual([
      ['stats-asked:m1', '/match?id=m1&focus=my-stats'],
      ['stats-asked:m2', '/match?id=m2&focus=my-stats'],
      ['stats-corrected:m3', '/match?id=m3&focus=my-stats'],
    ]);
  });

  it('a match someone put me in opens at its top, agreeing with me', () => {
    const items = homeNews({ ...nothing, mySex: 'WOMAN', addedToMatches: [{ id: 'm1' }] });
    expect(items[0]).toMatchObject({
      label: 'Inscrite à un match',
      detail: 'On t’a mis dans la feuille du match',
    });
    expect(targetUrl(items[0].target)).toBe('/match?id=m1');
  });

  it('one request opens its own row, several their list', () => {
    expect(
      links({
        ...nothing,
        challengesReceived: ['c1'],
        opponentRequests: ['m1'],
        matchInvitations: ['m2'],
        teamInvitations: ['t1'],
        friendRequests: ['p1'],
      }),
    ).toEqual([
      ['challenges', '/matches?focus=challenge-c1'],
      ['opponent-requests', '/matches?focus=opponent-request-m1'],
      ['match-invitations', '/matches?focus=match-invitation-m2'],
      ['team-invitations', '/teams?focus=team-invitation-t1'],
      ['friends', '/friends?focus=friend-request-p1'],
    ]);
    expect(
      links({
        ...nothing,
        challengesReceived: ['c1', 'c2'],
        opponentRequests: ['m1', 'm2'],
        matchInvitations: ['m3', 'm4'],
        teamInvitations: ['t1', 't2'],
        friendRequests: ['p1', 'p2'],
      }),
    ).toEqual([
      ['challenges', '/matches?focus=challenges'],
      ['opponent-requests', '/matches?focus=opponent-requests'],
      ['match-invitations', '/matches?focus=match-invitations'],
      ['team-invitations', '/teams?focus=team-invitations'],
      ['friends', '/friends?focus=friend-requests'],
    ]);
  });

  it('the card, the badges and the rewards open their page', () => {
    expect(
      links({
        ...nothing,
        cardNews: 'nouvelles notes',
        badgeNews: { label: 'Nouveau badge !', detail: 'Triplé', count: 1 },
        rewardNews: { label: 'Nouvelle récompense !', detail: 'Cadre · Or', count: 1 },
        acceptedFriends: ['Léa'],
      }),
    ).toEqual([
      ['card', '/card'],
      ['badges', '/card?section=badges'],
      ['rewards', '/card-look'],
      ['friends-accepted', '/friends'],
    ]);
  });
});

describe('the order of the rows', () => {
  it('matches to confirm and scores come after the challenges, stats after them', () => {
    expect(
      homeNews({
        ...nothing,
        challengesReceived: ['c1'],
        opponentRequests: ['m1', 'm2'],
        scoreContests: [{ id: 'm3' }],
        scoresToConfirm: [{ id: 'm4' }],
        statsToEnter: [{ id: 'm5', side: 'A' }],
        declarationsToAnswer: [{ id: 'm6', count: 1 }],
      }).map((item) => item.key),
    ).toEqual([
      'challenges',
      'opponent-requests',
      'score-contest:m3',
      'score-to-confirm:m4',
      'stats-to-enter:m5',
      'declarations:m6',
    ]);
  });

  it('opponent requests say how many (#270)', () => {
    expect(homeNews({ ...nothing, opponentRequests: ['m1', 'm2'] })[0]).toMatchObject({
      label: 'Des matchs à confirmer',
      badge: 2,
    });
  });
});

describe('accepted friend requests (#357)', () => {
  it('names who accepted', () => {
    expect(homeNews({ ...nothing, acceptedFriends: ['Léa'] })[0]).toMatchObject({
      label: 'Léa a accepté ta demande',
      detail: 'Vous êtes maintenant amis',
      badge: 1,
    });
  });

  it('a few names, then the rest counted', () => {
    expect(homeNews({ ...nothing, acceptedFriends: ['Léa', 'Hugo', 'Sami'] })[0]).toMatchObject({
      label: '3 demandes acceptées',
      detail: 'Vous êtes maintenant amis avec Léa, Hugo et Sami',
    });
    expect(
      homeNews({ ...nothing, acceptedFriends: ['Léa', 'Hugo', 'Sami', 'Noé'] })[0].detail,
    ).toBe('Vous êtes maintenant amis avec Léa, Hugo et 2 autres');
  });
});

describe('new badges (#56) and card rewards (#300)', () => {
  it('come right after the card, the rewards after the badges that unlock them', () => {
    const items = homeNews({
      ...nothing,
      cardNews: 'nouvelles notes',
      challengesReceived: ['c1'],
      badgeNews: { label: '3 nouveaux badges', detail: 'Va voir ta vitrine', count: 3 },
      rewardNews: { label: 'Nouvelle récompense !', detail: 'Cadre · Or', count: 1 },
    });
    expect(items.map((item) => item.key)).toEqual(['card', 'badges', 'rewards', 'challenges']);
    expect(items[1]).toMatchObject({ label: '3 nouveaux badges', badge: 3 });
    expect(items[2].badge).toBe(0);
  });
});

describe('the page of each row (#392)', () => {
  const everything: NewsInput = {
    ...nothing,
    toRate: [{ matchId: 'm1', playedAt: DEC_10, left: 2, sexes: ['MAN'] }],
    cardNews: 'nouvelle carte',
    badgeNews: { label: 'Nouveau badge', detail: 'Buteur', count: 1 },
    rewardNews: { label: 'Nouvelle récompense', detail: 'Cadre', count: 1 },
    matchInvitations: ['m2'],
    challengesReceived: ['c1'],
    opponentRequests: ['m3'],
    scoreContests: [{ id: 'm4' }],
    scoresToConfirm: [{ id: 'm5' }],
    statsToEnter: [{ id: 'm6', side: 'A' }],
    declarationsToAnswer: [{ id: 'm7', count: 2 }],
    statsAsked: [{ id: 'm8' }],
    statsCorrected: [{ id: 'm9' }],
    addedToMatches: [{ id: 'm10', playedAt: DEC_12 }],
    teamInvitations: ['t1'],
    friendRequests: ['p1'],
    acceptedFriends: ['Léa'],
  };
  const pages = Object.fromEntries(homeNews(everything).map((item) => [item.key, item.pages]));

  it('puts what waits on a match on "Mes matchs", one row per match', () => {
    const onMatches = newsOf(homeNews(everything), ['matches']).map((item) => item.key);
    expect(onMatches).toEqual([
      'challenges',
      'opponent-requests',
      'score-contest:m4',
      'score-to-confirm:m5',
      'stats-to-enter:m6',
      'declarations:m7',
      'stats-asked:m8',
      'stats-corrected:m9',
      'match-added:m10',
      'match-invitations',
    ]);
  });

  it('puts the ratings on "Noter", the card and its rewards on "Mon Pack"', () => {
    expect(pages['rate:m1']).toEqual(['rate']);
    expect(pages.card).toEqual(['pack']);
    expect(pages.badges).toEqual(['pack']);
    expect(pages.rewards).toEqual(['pack']);
  });

  it('shows a challenge on "Mes équipes" too, with the team invitations', () => {
    expect(newsOf(homeNews(everything), ['teams']).map((item) => item.key)).toEqual([
      'challenges',
      'team-invitations',
    ]);
  });

  it('puts the friend requests and the accepted ones on "Mes amis"', () => {
    expect(newsOf(homeNews(everything), ['friends']).map((item) => item.key)).toEqual([
      'friends',
      'friends-accepted',
    ]);
  });

  it('gives every row a page: nothing shows only on the home page', () => {
    expect(Object.values(pages).every((list) => list.length > 0)).toBe(true);
  });
});

describe('rows marked done (#394)', () => {
  const waiting: NewsInput = {
    ...nothing,
    toRate: [{ matchId: 'm1', left: 2, sexes: ['MAN'] }],
    cardNews: 'nouvelle carte',
    challengesReceived: ['c1'],
    scoresToConfirm: [{ id: 'm2' }],
    statsToEnter: [{ id: 'm3', side: 'B' }],
    declarationsToAnswer: [{ id: 'm4', count: 1, at: 1000 }],
    statsAsked: [{ id: 'm5', at: 2000 }],
    statsCorrected: [{ id: 'm6' }],
    addedToMatches: [{ id: 'm7' }],
    acceptedFriends: ['Léa'],
  };
  const doneKeys = Object.fromEntries(homeNews(waiting).map((item) => [item.key, item.done]));

  it('gives a key to each row that can wait', () => {
    expect(doneKeys).toEqual({
      'rate:m1': 'rate:m1',
      card: 'seen:card',
      challenges: undefined,
      'score-to-confirm:m2': 'score:m2',
      'stats-to-enter:m3': 'stats:m3:B',
      'declarations:m4': 'declarations:m4:1000',
      'stats-asked:m5': 'stats-asked:m5:2000',
      'stats-corrected:m6': 'seen:corrected:m6',
      'match-added:m7': 'seen:added:m7',
      'friends-accepted': 'seen:friends-accepted',
    });
  });

  it('leaves out the rows marked done, on any device', () => {
    const keys = homeNews({ ...waiting, done: new Set(['rate:m1', 'stats:m3:B']) }).map(
      (item) => item.key,
    );
    expect(keys).not.toContain('rate:m1');
    expect(keys).not.toContain('stats-to-enter:m3');
    expect(keys).toContain('score-to-confirm:m2');
  });

  it('shows a row again on a new declaration or a new request', () => {
    const later = homeNews({
      ...waiting,
      declarationsToAnswer: [{ id: 'm4', count: 2, at: 5000 }],
      statsAsked: [{ id: 'm5', at: 6000 }],
      done: new Set(['declarations:m4:1000', 'stats-asked:m5:2000']),
    }).map((item) => item.key);
    expect(later).toEqual(expect.arrayContaining(['declarations:m4', 'stats-asked:m5']));
  });

  it('offers nothing to tick on an answer, nor on a row without its time', () => {
    const rows = homeNews({
      ...waiting,
      declarationsToAnswer: [{ id: 'm4', count: 1 }],
      matchInvitations: ['m8'],
      friendRequests: ['p1'],
    });
    const done = (key: string) => rows.find((item) => item.key === key)?.done;
    expect(done('declarations:m4')).toBeUndefined();
    expect(done('match-invitations')).toBeUndefined();
    expect(done('friends')).toBeUndefined();
  });
});
