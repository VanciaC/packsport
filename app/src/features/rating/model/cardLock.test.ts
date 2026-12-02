import { lockOf, lockedMatchText } from './cardLock';

const NOW = new Date('2026-12-02T10:00:00Z');

describe('lockedMatchText', () => {
  test('counts the players left to rate and the time left before rating closes', () => {
    expect(
      lockedMatchText(
        {
          playedAt: '2026-12-01T19:00:00Z',
          closesAt: '2026-12-05T08:00:00Z',
          rated: 0,
          required: 2,
        },
        NOW,
      ),
    ).toEqual({
      title: 'Tes notes du 1 déc. t’attendent',
      detail:
        'Note encore 2 joueurs de ce match pour les voir. ' +
        'Sinon, elles comptent à la clôture des notes, dans 70 h.',
    });
  });

  test('says one player in the singular', () => {
    const text = lockedMatchText(
      { playedAt: '2026-12-01T19:00:00Z', closesAt: '2026-12-02T10:30:00Z', rated: 1, required: 2 },
      NOW,
    );
    expect(text.detail).toBe(
      'Note encore 1 joueur de ce match pour les voir. ' +
        'Sinon, elles comptent à la clôture des notes, dans 30 min.',
    );
  });

  test('dates the match in Paris time', () => {
    // 23:30 UTC on 30 November is already 1 December in Paris.
    const text = lockedMatchText(
      { playedAt: '2026-11-30T23:30:00Z', closesAt: '2026-12-03T10:00:00Z', rated: 0, required: 1 },
      NOW,
    );
    expect(text.title).toBe('Tes notes du 1 déc. t’attendent');
  });
});

describe('lockOf', () => {
  test('keeps a complete lock', () => {
    expect(
      lockOf({
        playedAt: '2026-12-01T19:00:00Z',
        closesAt: '2026-12-05T08:00:00Z',
        rated: 1,
        required: 2,
      }),
    ).toEqual({
      playedAt: '2026-12-01T19:00:00Z',
      closesAt: '2026-12-05T08:00:00Z',
      rated: 1,
      required: 2,
    });
  });

  test('is null without a lock or with an incomplete one', () => {
    expect(lockOf(null)).toBeNull();
    expect(lockOf(undefined)).toBeNull();
    expect(lockOf({ playedAt: '2026-12-01T19:00:00Z', rated: 0, required: 2 })).toBeNull();
  });
});
