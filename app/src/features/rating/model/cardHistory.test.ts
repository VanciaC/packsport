import { HIDDEN_VALUE } from './cardDisplay';
import { historyCount, historyLink, historyRow, type HistoryEntry } from './cardHistory';

const entry: HistoryEntry = {
  matchId: 'm1',
  playedAt: '2026-11-18T19:00:00Z',
  side: 'B',
  ownName: null,
  opponentName: 'Les Bleus',
  score: [{ sideA: 2, sideB: 3 }],
  result: 'WIN',
  overall: 7.4,
  locked: false,
};

describe('historyCount', () => {
  test('counts the matches over the period', () => {
    expect(historyCount(4, 'LAST_30_DAYS')).toBe('4 matchs sur 30 jours');
    expect(historyCount(1, 'SEASON')).toBe('1 match cette saison');
    expect(historyCount(12, 'ALL_TIME')).toBe('12 matchs notés');
    expect(historyCount(1, 'ALL_TIME')).toBe('1 match noté');
    expect(historyCount(0, 'ALL_TIME')).toBe('0 match noté');
  });

  test('links to the history', () => {
    expect(historyLink(4, 'LAST_30_DAYS')).toBe('4 matchs sur 30 jours · Voir l’historique');
  });
});

describe('historyRow', () => {
  test('puts the player side first and names the opponent', () => {
    const row = historyRow(entry);
    expect(row.date).toBe('18 nov.');
    expect(row.opponent).toBe('contre Les Bleus');
    expect(row.score).toBe('3 – 2');
    expect(row.result).toEqual({ label: 'Victoire', tone: 'win' });
    expect(row.rating).toBe('7.4');
    expect(row.spoken).toBe('18 nov., contre Les Bleus, Victoire, 3 – 2, note 7.4 sur 10');
  });

  test('a side without a free name gets the default one', () => {
    expect(historyRow({ ...entry, opponentName: null }).opponent).toBe('contre Équipe A');
    expect(historyRow({ ...entry, side: 'A', opponentName: ' ' }).opponent).toBe('contre Équipe B');
  });

  test('a hidden rating and a locked match show a dash', () => {
    expect(historyRow({ ...entry, overall: null }).rating).toBe(HIDDEN_VALUE);
    expect(historyRow({ ...entry, overall: null }).spoken).toContain('pas encore assez de notes');
    const locked = historyRow({ ...entry, overall: null, locked: true });
    expect(locked.rating).toBe(HIDDEN_VALUE);
    expect(locked.locked).toBe(true);
    expect(locked.spoken).toContain('notes verrouillées');
  });

  test('no score, no result', () => {
    const row = historyRow({ ...entry, score: [], result: null });
    expect(row.score).toBeNull();
    expect(row.result).toBeNull();
  });
});
