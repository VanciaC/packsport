import { homeNews, type NewsInput } from './news';

const nothing: NewsInput = {
  leftToRate: 0,
  leftSexes: [],
  mySex: 'MAN',
  cardNews: null,
  badgeNews: null,
  rewardNews: null,
  matchInvitations: 0,
  challengesReceived: 0,
  opponentRequests: 0,
  scoreContests: 0,
  teamInvitations: 0,
  friendRequests: 0,
};

describe('homeNews (#221)', () => {
  it('is empty when nothing is new: the screen says "Rien à signaler"', () => {
    expect(homeNews(nothing)).toEqual([]);
  });

  it('lists only what waits, rating first, each row opening its page', () => {
    const items = homeNews({
      ...nothing,
      leftToRate: 3,
      cardNews: 'nouvelle carte',
      challengesReceived: 1,
      matchInvitations: 2,
      teamInvitations: 1,
      friendRequests: 2,
    });
    expect(items.map((item) => [item.key, item.href])).toEqual([
      ['rate', '/rate'],
      ['card', '/card'],
      ['challenges', '/matches'],
      ['match-invitations', '/matches'],
      ['team-invitations', '/teams'],
      ['friends', '/friends'],
    ]);
    expect(items[0]).toMatchObject({ detail: '3 joueurs attendent ta note', badge: 3 });
    expect(items[1].label).toBe('Nouvelle carte dispo !');
    expect(items[2]).toMatchObject({
      label: 'Une équipe te défie',
      detail: '1 défi à accepter ou refuser',
    });
    expect(items[3].detail).toBe('2 invitations à un match');
    // #232: each opens its page at its section; rating and the card at the top.
    expect(items.map((item) => item.focus)).toEqual([
      undefined,
      undefined,
      'challenges',
      'match-invitations',
      'team-invitations',
      'friend-requests',
    ]);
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
      leftToRate: 1,
      leftSexes: ['WOMAN'],
      matchInvitations: 1,
    });
    expect(items[0]).toMatchObject({
      label: 'Noter mes coéquipières',
      detail: '1 joueuse attend ta note',
    });
    expect(items[1].label).toBe('Invitée à un match');
  });
});

describe('opponent requests (#270)', () => {
  it('come after the challenges, to the section of "Mes matchs"', () => {
    const items = homeNews({ ...nothing, challengesReceived: 1, opponentRequests: 2 });
    expect(items.map((item) => item.key)).toEqual(['challenges', 'opponent-requests']);
    expect(items[1]).toMatchObject({
      label: 'Des matchs à confirmer',
      badge: 2,
      href: '/matches',
      focus: 'opponent-requests',
    });
  });
});

describe('score contests (#297)', () => {
  it('come after the matches to confirm, to the section of "Mes matchs"', () => {
    const items = homeNews({ ...nothing, opponentRequests: 1, scoreContests: 1 });
    expect(items.map((item) => item.key)).toEqual(['opponent-requests', 'score-contests']);
    expect(items[1]).toMatchObject({
      label: 'Un score contesté',
      badge: 1,
      href: '/matches',
      focus: 'score-contests',
    });
  });
});

describe('scores to confirm and stats to enter (#349)', () => {
  it('come after the contested scores, to the played matches', () => {
    const items = homeNews({ ...nothing, scoreContests: 1, scoresToConfirm: 2, statsToEnter: 1 });
    expect(items.map((item) => item.key)).toEqual([
      'score-contests',
      'scores-to-confirm',
      'stats-to-enter',
    ]);
    expect(items[1]).toMatchObject({
      label: 'Des scores à confirmer',
      badge: 2,
      href: '/matches',
      focus: 'follow-ups',
    });
    expect(items[2]).toMatchObject({
      label: 'Saisis les stats de ton équipe',
      detail: '1 match attend les buts et les passes décisives',
      badge: 1,
    });
  });
});

describe('declared stats (#350)', () => {
  it('ask the manager of the side to answer them', () => {
    const items = homeNews({ ...nothing, statsToEnter: 1, declarationsToAnswer: 2 });
    expect(items.map((item) => item.key)).toEqual(['stats-to-enter', 'declarations']);
    expect(items[1]).toMatchObject({
      label: 'Des stats à valider',
      detail: '2 déclarations de tes joueurs en attente',
      badge: 2,
      focus: 'follow-ups',
    });
  });
});

describe('my stats asked or corrected (#373)', () => {
  it('one match opens at my stats', () => {
    const [item] = homeNews({ ...nothing, statsAsked: ['m1'] });
    expect(item).toMatchObject({
      key: 'stats-asked',
      label: 'T’en as mis combien ?',
      detail: 'Ton équipe te demande tes buts et passes décisives',
      badge: 1,
      href: '/match',
      params: { id: 'm1' },
      focus: 'my-stats',
    });
  });

  it('several open "Mes matchs"', () => {
    const items = homeNews({ ...nothing, statsAsked: ['m1', 'm2'], statsCorrected: ['m3', 'm4'] });
    expect(items.map((item) => [item.key, item.href, item.badge])).toEqual([
      ['stats-asked', '/matches', 2],
      ['stats-corrected', '/matches', 2],
    ]);
    expect(items[1].detail).toBe('Ton équipe a ajusté tes stats de 2 matchs');
  });
});

describe('put in a match by someone else', () => {
  it('one opens the match, agreeing with me', () => {
    const [item] = homeNews({ ...nothing, mySex: 'WOMAN', addedToMatches: ['m1'] });
    expect(item).toMatchObject({
      key: 'match-added',
      label: 'Inscrite à un match',
      detail: 'On t’a mis dans la feuille d’un match',
      badge: 1,
      href: '/match',
      params: { id: 'm1' },
    });
    expect(item.focus).toBeUndefined();
  });

  it('several open "Mes matchs"', () => {
    const [item] = homeNews({ ...nothing, addedToMatches: ['m1', 'm2'] });
    expect(item).toMatchObject({
      label: 'Inscrit à un match',
      detail: 'On t’a mis dans 2 matchs',
      badge: 2,
      href: '/matches',
    });
  });
});

describe('accepted friend requests (#357)', () => {
  it('names who accepted, to the friends page', () => {
    const [item] = homeNews({ ...nothing, acceptedFriends: ['Léa'] });
    expect(item).toMatchObject({
      key: 'friends-accepted',
      label: 'Léa a accepté ta demande',
      detail: 'Vous êtes maintenant amis',
      badge: 1,
      href: '/friends',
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

describe('new badges (#56)', () => {
  it('come right after the card, to "Mes badges"', () => {
    const items = homeNews({
      ...nothing,
      cardNews: 'nouvelles notes',
      challengesReceived: 1,
      badgeNews: { label: '3 nouveaux badges', detail: 'Va voir ta vitrine', count: 3 },
    });
    expect(items.map((item) => item.key)).toEqual(['card', 'badges', 'challenges']);
    expect(items[1]).toMatchObject({
      label: '3 nouveaux badges',
      badge: 3,
      href: '/card?section=badges',
    });
  });
});

describe('card rewards (#300)', () => {
  it('come after the badges that unlock them, to "Personnaliser ma carte"', () => {
    const items = homeNews({
      ...nothing,
      badgeNews: { label: 'Nouveau badge !', detail: 'Triplé', count: 1 },
      rewardNews: { label: 'Nouvelle récompense !', detail: 'Cadre · Or', count: 1 },
    });
    expect(items.map((item) => item.key)).toEqual(['badges', 'rewards']);
    expect(items[1]).toMatchObject({ badge: 0, href: '/card-look' });
  });
});
