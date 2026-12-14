import {
  challengeBadge,
  challengeProblem,
  challengeRequest,
  freshChallenge,
  sentStatusText,
  type ChallengeForm,
} from './challenge';

const now = new Date(2026, 11, 2, 12, 0);
const bleus = { id: 'bleus', name: 'Les Bleus', handle: 'Les Bleus#X4K' };
const form: ChallengeForm = {
  teamId: 'boulot',
  opponent: bleus,
  date: '09/12/2026',
  time: '19:00',
  location: ' Le Five Paris 13 ',
  center: null,
  playersPerSide: 5,
};

describe('freshChallenge', () => {
  test('one week from today at 19:00, no opponent yet', () => {
    expect(freshChallenge('boulot', 5, now)).toEqual({
      teamId: 'boulot',
      opponent: null,
      date: '09/12/2026',
      time: '19:00',
      location: '',
      center: null,
      playersPerSide: 5,
    });
  });
});

describe('challengeProblem', () => {
  test('a complete challenge for a match to come', () => {
    expect(challengeProblem(form, now)).toBeNull();
  });

  test('my team, then the opponent, then a date to come', () => {
    expect(challengeProblem({ ...form, teamId: null }, now)).toBe('Choisis ton équipe.');
    expect(challengeProblem({ ...form, opponent: null }, now)).toBe(
      'Trouve l’équipe à défier par son identifiant.',
    );
    expect(challengeProblem({ ...form, opponent: { ...bleus, id: 'boulot' } }, now)).toBe(
      'Une équipe ne peut pas se défier elle-même.',
    );
    expect(challengeProblem({ ...form, date: '31/02/2026' }, now)).toBe(
      'Indique la date (JJ/MM/AAAA) et l’heure (HH:MM) du match.',
    );
    expect(challengeProblem({ ...form, date: '01/12/2026' }, now)).toBe(
      'Un défi, c’est pour un match à venir.',
    );
    expect(challengeProblem({ ...form, location: 'x'.repeat(101) }, now)).toBe(
      'Le lieu fait 100 caractères maximum.',
    );
  });
});

describe('challengeRequest', () => {
  test('the body of POST /api/teams/{teamId}/challenges', () => {
    expect(challengeRequest(form)).toEqual({
      opponentTeamId: 'bleus',
      playedAt: new Date(2026, 11, 9, 19, 0).toISOString(),
      location: 'Le Five Paris 13',
      centerId: undefined,
      playersPerSide: 5,
    });
    expect(challengeRequest({ ...form, location: '  ' }).location).toBeUndefined();
  });

  test('with a center of the list (#89)', () => {
    const center = { id: 'c1', label: 'Le Five, Créteil' };
    expect(challengeRequest({ ...form, location: center.label, center }).centerId).toBe('c1');
  });
});

describe('sentStatusText', () => {
  test('what became of a challenge sent', () => {
    expect(sentStatusText('PENDING', 'Les Bleus')).toBe('En attente de la réponse de Les Bleus.');
    expect(sentStatusText('ACCEPTED', 'Les Bleus')).toBe(
      'Les Bleus a accepté : le match est créé.',
    );
    expect(sentStatusText('DECLINED', 'Les Bleus')).toBe('Les Bleus a refusé.');
    expect(sentStatusText('EXPIRED', 'Les Bleus')).toBe('Expiré : pas de réponse avant le match.');
  });
});

describe('challengeBadge', () => {
  test('says a challenge waits for my answer, or for theirs', () => {
    expect(challengeBadge('PENDING', true)).toEqual({ label: 'Défi reçu', tone: 'brand' });
    expect(challengeBadge('PENDING', false)).toEqual({ label: 'En attente', tone: 'muted' });
  });

  test('says how it ended', () => {
    expect(challengeBadge('ACCEPTED', false).label).toBe('Match créé');
    expect(challengeBadge('DECLINED', false).label).toBe('Refusé');
    expect(challengeBadge('EXPIRED', true).label).toBe('Expiré');
  });
});
