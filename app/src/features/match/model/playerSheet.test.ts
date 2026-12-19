import type { StatLine } from './matchSheet';
import {
  answerLabel,
  answerMax,
  answerStats,
  canAsk,
  declarationFit,
  rowState,
  rowStatus,
} from './playerSheet';

describe('rowState (#373)', () => {
  test('an answer waits first, then what is saved, then the request', () => {
    expect(rowState({ asked: false })).toBe('empty');
    expect(rowState({ asked: true })).toBe('asked');
    expect(rowState({ asked: true, declared: { GOALS: 1 } })).toBe('declared');
    expect(rowState({ asked: false, saved: { GOALS: 0, ASSISTS: null } })).toBe('filled');
    expect(rowState({ asked: false, saved: { GOALS: null, ASSISTS: null } })).toBe('unknown');
    expect(rowState({ asked: false, saved: { GOALS: 1 }, declared: { GOALS: 2 } })).toBe(
      'declared',
    );
  });
});

describe('rowStatus', () => {
  const player = { name: 'Hugo', guest: false, enteredByMe: true };
  test('in the manager’s words', () => {
    expect(rowStatus('empty', player)).toBe('Pas encore rempli');
    expect(rowStatus('empty', { ...player, guest: true })).toBe(
      'Invité, sans l’app : remplis pour lui',
    );
    expect(rowStatus('asked', player)).toBe('Demande envoyée, en attente…');
    expect(rowStatus('declared', player)).toBe('Hugo a répondu');
    expect(rowStatus('filled', player)).toBe('Rempli par toi');
    expect(rowStatus('filled', { ...player, enteredByMe: false })).toBe('Rempli');
    expect(rowStatus('unknown', player)).toBe('Je sais plus · ça ne bloque rien');
  });
});

describe('canAsk', () => {
  const hugo = { id: 'hugo', guest: false };
  test('a player with the app, not me, with nothing known or asked', () => {
    expect(canAsk('empty', hugo, 'me')).toBe(true);
    expect(canAsk('empty', { ...hugo, guest: true }, 'me')).toBe(false);
    expect(canAsk('empty', { ...hugo, deleted: true }, 'me')).toBe(false);
    expect(canAsk('empty', hugo, 'hugo')).toBe(false);
    expect(canAsk('asked', hugo, 'me')).toBe(false);
    expect(canAsk('filled', hugo, 'me')).toBe(false);
  });
});

describe('declarationFit', () => {
  // Side A scored 8; "me" has 1 goal and 2 assists already.
  const lines: StatLine[] = [
    { playerId: 'me', side: 'A', stats: { GOALS: 1, ASSISTS: 2 } },
    { playerId: 'hugo', side: 'A', stats: { GOALS: null, ASSISTS: null } },
    { playerId: 'zoe', side: 'B', stats: { GOALS: 5, ASSISTS: 5 } },
  ];

  test('fits within what is left of the side’s goals', () => {
    expect(declarationFit({ GOALS: 4, ASSISTS: 1 }, lines, 'hugo', 'A', 8)).toEqual({
      over: false,
      overText: null,
      fitted: { GOALS: 4, ASSISTS: 1 },
    });
  });

  test('over: says what is left, and "Corriger" cuts it down to it', () => {
    expect(declarationFit({ GOALS: 8, ASSISTS: 0 }, lines, 'hugo', 'A', 8)).toEqual({
      over: true,
      overText: 'Ça dépasse : il ne reste que 7 buts à donner. Corrige-le.',
      fitted: { GOALS: 7, ASSISTS: 0 },
    });
    expect(declarationFit({ GOALS: 0, ASSISTS: 7 }, lines, 'hugo', 'A', 8).overText).toBe(
      'Ça dépasse : il ne reste que 6 passes à donner. Corrige-le.',
    );
  });

  test('an unknown stat stays unknown and counts as zero', () => {
    expect(declarationFit({ GOALS: null, ASSISTS: 1 }, lines, 'hugo', 'A', 8)).toEqual({
      over: false,
      overText: null,
      fitted: { GOALS: null, ASSISTS: 1 },
    });
  });
});

describe('the answer to "T’en as mis combien ?"', () => {
  test('the + stops at the score less the other stat, up to 30', () => {
    expect(answerMax(8, null)).toBe(8);
    expect(answerMax(8, 'unknown')).toBe(8);
    expect(answerMax(8, 3)).toBe(5);
    expect(answerMax(30, 0)).toBe(30);
    expect(answerMax(2, 3)).toBe(0);
  });

  test('sent without the untouched stats, "Je sais plus" as null', () => {
    expect(answerStats({ GOALS: 2, ASSISTS: null })).toEqual({ GOALS: 2 });
    expect(answerStats({ GOALS: 'unknown', ASSISTS: 0 })).toEqual({ GOALS: null, ASSISTS: 0 });
  });

  test('the button says what goes', () => {
    expect(answerLabel({ GOALS: null, ASSISTS: null }, 'Mehdi')).toBe(
      'Choisis ou dis « Je sais plus »',
    );
    expect(answerLabel({ GOALS: 'unknown', ASSISTS: 'unknown' }, 'Mehdi')).toBe(
      'Dire à Mehdi que je sais plus',
    );
    expect(answerLabel({ GOALS: 2, ASSISTS: 1 }, 'Mehdi')).toBe(
      'Envoyer à Mehdi · 2 buts · 1 passe',
    );
    expect(answerLabel({ GOALS: 'unknown', ASSISTS: null }, 'ton équipe')).toBe(
      'Envoyer à ton équipe · buts : ?',
    );
  });
});
