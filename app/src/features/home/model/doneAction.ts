/**
 * #394: what "Marquer comme fait" does with a row's key. What is to do (a match to rate, stats to
 * enter...) is kept by the server under its key; what is only news is marked seen where it already
 * was, like opening its page: the card, the badges, the rewards, the accepted friends, a match I
 * was put in, my corrected stats.
 */
export type DoneAction =
  | { kind: 'key'; key: string }
  | { kind: 'card' }
  | { kind: 'badges' }
  | { kind: 'rewards' }
  | { kind: 'friends-accepted' }
  | { kind: 'match'; what: 'added' | 'corrected'; matchId: string };

export function doneAction(key: string): DoneAction {
  if (!key.startsWith('seen:')) return { kind: 'key', key };
  const [, what, matchId] = key.split(':');
  if ((what === 'added' || what === 'corrected') && matchId) {
    return { kind: 'match', what, matchId };
  }
  if (what === 'card' || what === 'badges' || what === 'rewards' || what === 'friends-accepted') {
    return { kind: what };
  }
  throw new Error(`Unknown news key: ${key}`);
}
