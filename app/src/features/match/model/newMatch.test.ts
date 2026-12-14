import {
  formatDay,
  newMatchProblem,
  newMatchRequest,
  playedAt,
  sideFromTeam,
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
  center: null,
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
    ).toBe('Ton équipe : 5 joueurs minimum (4 pour l’instant).');
    expect(
      newMatchProblem({ ...form, sideB: { players: players(10, 9), guests: ['K', 'Z'] } }, 5, now),
    ).toBe('Adversaire : 10 joueurs maximum, remplaçants compris.');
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
    expect(body.centerId).toBeUndefined();
  });

  test('an opponent team goes empty with its id, my team with its own (#270)', () => {
    const lions = { id: 't9', name: 'Les Lions', handle: 'Les Lions#K7Q' };
    const body = newMatchRequest(
      {
        ...form,
        sideA: { ...form.sideA, teamId: 't1' },
        sideB: { ...form.sideB, opponentTeam: lions },
      },
      'FOOTBALL',
    );
    expect(body.sideA.teamId).toBe('t1');
    expect(body.sideB).toEqual({
      name: undefined,
      playerIds: [],
      guestNames: [],
      teamId: 't9',
    });
  });

  test('with a center of the list (#89)', () => {
    const center = { id: 'c1', label: 'Le Five, Créteil' };
    const body = newMatchRequest({ ...form, location: center.label, center }, 'FOOTBALL');
    expect(body.centerId).toBe('c1');
    expect(body.location).toBe('Le Five, Créteil');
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

describe('an opponent team (#270)', () => {
  test('needs no players, and keeps its name apart from mine', () => {
    const lions = { id: 't9', name: 'Les Lions', handle: 'Les Lions#K7Q' };
    const against = { ...form, sideB: { players: [], guests: [], opponentTeam: lions } };
    expect(newMatchProblem(against, 2, now)).toBeNull();
    expect(
      newMatchProblem({ ...against, sideA: { ...form.sideA, name: 'les lions' } }, 2, now),
    ).toBe('Les deux équipes ne peuvent pas avoir le même nom.');
  });
});

describe('side names (US-19, #207)', () => {
  test('two sides can’t share a name, case and spaces aside', () => {
    const named = {
      ...form,
      sideA: { ...form.sideA, name: 'Les Bleus' },
      sideB: { ...form.sideB, name: ' les bleus ' },
    };
    expect(newMatchProblem(named, 2, now)).toBe(
      'Les deux équipes ne peuvent pas avoir le même nom.',
    );
    expect(
      newMatchProblem({ ...named, sideB: { ...named.sideB, name: 'Les Verts' } }, 2, now),
    ).toBeNull();
  });

  test('blank names keep the defaults, even on both sides', () => {
    const blank = {
      ...form,
      sideA: { ...form.sideA, name: ' ' },
      sideB: { ...form.sideB, name: '' },
    };
    expect(newMatchProblem(blank, 2, now)).toBeNull();
    const request = newMatchRequest(blank, 'FOOTBALL');
    expect(request.sideA.name).toBeUndefined();
    expect(request.sideB.name).toBeUndefined();
  });

  test('a name is sent trimmed, and too long a name is refused', () => {
    const named = { ...form, sideA: { ...form.sideA, name: '  Les Bleus ' } };
    expect(newMatchRequest(named, 'FOOTBALL').sideA.name).toBe('Les Bleus');
    const long = { ...form, sideA: { ...form.sideA, name: 'x'.repeat(31) } };
    expect(newMatchProblem(long, 2, now)).toBe('Ton équipe : le nom fait 30 caractères maximum.');
  });
});

describe('sideFromTeam', () => {
  const team = {
    id: 't1',
    name: 'Les Bleus',
    members: [
      { playerId: '1', displayName: 'Alice', sex: 'WOMAN' as const },
      { playerId: '2', displayName: 'Bob' },
      { playerId: '3', displayName: 'Tonton', guest: true },
    ],
  };

  test('fills the side with the members, guests included, under the team’s name', () => {
    expect(sideFromTeam(team, new Set())).toEqual({
      players: [
        { id: '1', displayName: 'Alice', photoUrl: undefined, sex: 'WOMAN', guest: false },
        { id: '2', displayName: 'Bob', photoUrl: undefined, sex: undefined, guest: false },
        { id: '3', displayName: 'Tonton', photoUrl: undefined, sex: undefined, guest: true },
      ],
      guests: [],
      name: 'Les Bleus',
      teamId: 't1',
    });
  });

  test('leaves out the members already on the other side', () => {
    expect(sideFromTeam(team, new Set(['2'])).players.map((p) => p.id)).toEqual(['1', '3']);
  });
});
