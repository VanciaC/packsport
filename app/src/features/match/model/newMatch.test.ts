import {
  formatDay,
  newMatchProblem,
  newMatchRequest,
  playedAt,
  withGuest,
  withPlayer,
  type NewMatchForm,
  type PickedPlayer,
} from './newMatch';

const player = (id: string): PickedPlayer => ({ id, displayName: `P${id}` });
const players = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => player(String(from + i)));

const form: NewMatchForm = {
  date: '20/11/2026',
  time: '19:30',
  location: ' Le Five Paris 13 ',
  playersPerSide: 5,
  sideA: { players: players(1, 5), guests: [] },
  sideB: { players: players(10, 4), guests: ['Karim'] },
};
const now = new Date(2026, 11, 1, 12, 0);

describe('playedAt', () => {
  test('reads a French date and a time, in local time', () => {
    expect(playedAt('20/11/2026', '19:30')).toEqual(new Date(2026, 10, 20, 19, 30));
    expect(playedAt('5/1/2026', '9h05')).toEqual(new Date(2026, 0, 5, 9, 5));
  });

  test('refuses what can’t be a date', () => {
    expect(playedAt('31/02/2026', '19:00')).toBeNull();
    expect(playedAt('2026-11-20', '19:00')).toBeNull();
    expect(playedAt('20/11/2026', '25:00')).toBeNull();
  });
});

describe('formatDay', () => {
  test('JJ/MM/AAAA', () => {
    expect(formatDay(new Date(2026, 0, 5))).toBe('05/01/2026');
  });
});

describe('newMatchProblem', () => {
  test('null when the match can be created, guests counting in their side', () => {
    expect(newMatchProblem(form, 5, now)).toBeNull();
  });

  test('a date, already played', () => {
    expect(newMatchProblem({ ...form, date: 'demain' }, 5, now)).toBe(
      'Indique la date (JJ/MM/AAAA) et l’heure (HH:MM) du match.',
    );
    expect(newMatchProblem({ ...form, date: '10/12/2026' }, 5, now)).toBe(
      'Le match doit déjà avoir eu lieu : on saisit le score après.',
    );
  });

  test('the size of each side, substitutes included', () => {
    expect(
      newMatchProblem({ ...form, sideA: { players: players(1, 4), guests: [] } }, 5, now),
    ).toBe('Équipe A : 5 joueurs minimum (4 pour l’instant).');
    expect(
      newMatchProblem({ ...form, sideB: { players: players(10, 9), guests: ['K', 'Z'] } }, 5, now),
    ).toBe('Équipe B : 10 joueurs maximum, remplaçants compris.');
  });

  test('nobody on both sides', () => {
    expect(
      newMatchProblem(
        { ...form, sideB: { players: [player('1'), ...players(10, 4)], guests: [] } },
        5,
        now,
      ),
    ).toBe('Un joueur ne peut pas jouer dans les deux équipes.');
  });
});

describe('newMatchRequest', () => {
  test('the body of POST /api/matches', () => {
    const body = newMatchRequest(form, 'FOOTBALL');
    expect(body.playedAt).toBe(new Date(2026, 10, 20, 19, 30).toISOString());
    expect(body.location).toBe('Le Five Paris 13');
    expect(body.sideA.playerIds).toEqual(['1', '2', '3', '4', '5']);
    expect(body.sideB.guestNames).toEqual(['Karim']);
    expect(newMatchRequest({ ...form, location: '  ' }, 'FOOTBALL').location).toBeUndefined();
  });
});

describe('withPlayer, withGuest', () => {
  test('a player is added once, a blank guest not at all', () => {
    const side = { players: [player('1')], guests: [] };
    expect(withPlayer(side, player('1'))).toBe(side);
    expect(withPlayer(side, player('2')).players).toHaveLength(2);
    expect(withGuest(side, '  ')).toBe(side);
    expect(withGuest(side, ' Karim ').guests).toEqual(['Karim']);
  });
});
