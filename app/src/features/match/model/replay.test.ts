import type { NewMatchForm } from './newMatch';
import { newMatchRequest } from './newMatch';
import { latestPlayed, replayForm, type ReplaySource } from './replay';

const fresh: NewMatchForm = {
  date: '18/12/2026',
  time: '19:00',
  location: '',
  center: null,
  playersPerSide: 5,
  sideA: { players: [{ id: 'me', displayName: 'Moi' }], guests: [] },
  sideB: { players: [], guests: [] },
};

const player = (id: string, extra: object = {}) => ({
  id,
  displayName: id.toUpperCase(),
  ...extra,
});

const played = new Date(2026, 11, 16, 20, 30).toISOString();

const previous: ReplaySource = {
  id: 'm1',
  playedAt: played,
  location: 'Five Toulouse',
  playersPerSide: 7,
  mySide: 'A',
  sideA: {
    name: 'Les Bleus',
    teamId: 'bleus',
    referentId: 'ana',
    players: [player('me'), player('ana'), player('kim', { guest: true })],
  },
  sideB: {
    name: 'Les Potes',
    referentId: 'gone',
    players: [player('bob'), player('gone', { deleted: true }), player('zoe', { guest: true })],
  },
};

describe('replayForm (#351)', () => {
  it('copies both sides, the place, the format and the time; the date stays', () => {
    const form = replayForm(previous, fresh);

    expect(form.date).toBe('18/12/2026');
    expect(form.time).toBe('20:30');
    expect(form.location).toBe('Five Toulouse');
    expect(form.center).toBeNull();
    expect(form.playersPerSide).toBe(7);
    expect(form.sideA).toMatchObject({ name: 'Les Bleus', teamId: 'bleus', referentId: 'ana' });
    expect(form.sideA.players.map((p) => p.id)).toEqual(['me', 'ana', 'kim']);
    expect(form.sideA.players[2].guest).toBe(true);
    // A deleted player is left out, and their referent role with them.
    expect(form.sideB.players.map((p) => p.id)).toEqual(['bob', 'zoe']);
    expect(form.sideB.referentId).toBeNull();
    expect(form.sideB.opponentTeam).toBeUndefined();
  });

  it('puts my side first when I played on side B', () => {
    const form = replayForm(
      { ...previous, mySide: 'B', sideA: previous.sideB, sideB: previous.sideA },
      fresh,
    );

    expect(form.sideA).toMatchObject({ name: 'Les Bleus', teamId: 'bleus' });
    expect(form.sideA.players.map((p) => p.id)).toEqual(['me', 'ana', 'kim']);
    expect(form.sideB.name).toBe('Les Potes');
    expect(form.sideB.opponentTeam).toBeUndefined();
  });

  it('invites an opponent team of the app again, to say who played', () => {
    const form = replayForm(
      { ...previous, sideB: { name: 'Les Lions', teamId: 'lions', players: [player('leo')] } },
      fresh,
    );

    expect(form.sideB.players).toEqual([]);
    expect(form.sideB.opponentTeam).toMatchObject({ id: 'lions', name: 'Les Lions' });
    expect(newMatchRequest(form, 'FOOTBALL').sideB).toMatchObject({
      teamId: 'lions',
      playerIds: [],
    });
  });

  it('sends a referent only while they are still in the side', () => {
    const form = replayForm(previous, fresh);
    expect(newMatchRequest(form, 'FOOTBALL').sideA.referentId).toBe('ana');

    const without = { ...form.sideA, players: form.sideA.players.filter((p) => p.id !== 'ana') };
    expect(
      newMatchRequest({ ...form, sideA: without }, 'FOOTBALL').sideA.referentId,
    ).toBeUndefined();
  });

  it('keeps the fresh place when the match had none', () => {
    expect(replayForm({ ...previous, location: '  ' }, fresh).location).toBe('');
  });
});

describe('latestPlayed (#351)', () => {
  const now = new Date('2026-12-18T12:00:00Z');

  it('is the latest match already played, not one to come', () => {
    const matches = [
      { ...previous, id: 'old', playedAt: '2026-12-01T19:00:00Z' },
      { ...previous, id: 'next', playedAt: '2026-12-20T19:00:00Z' },
      { ...previous, id: 'last', playedAt: '2026-12-16T19:00:00Z' },
    ];
    expect(latestPlayed(matches, now)?.id).toBe('last');
  });

  it('is null without any', () => {
    expect(latestPlayed([], now)).toBeNull();
    expect(latestPlayed([{ ...previous, playedAt: '2026-12-20T19:00:00Z' }], now)).toBeNull();
  });
});
