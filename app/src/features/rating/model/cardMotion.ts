import { useSyncExternalStore } from 'react';

/**
 * Whether the cards move on this device (#326). It is a choice about my screen, not about my card:
 * it stays here, and the others still see my card move.
 */
const KEY = 'packsport.cardsPaused';

const listeners = new Set<() => void>();

const read = () => {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    // No storage (a phone's app, private browsing): until the app closes.
    return false;
  }
};
let paused: boolean | null = null;

export const areCardsPaused = () => (paused ??= read());

export function pauseCards(next: boolean) {
  paused = next;
  try {
    if (next) window.localStorage.setItem(KEY, '1');
    else window.localStorage.removeItem(KEY);
  } catch {
    // See read().
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The choice, and how to change it: every card on screen follows. */
export function useCardsPaused(): [boolean, (paused: boolean) => void] {
  return [useSyncExternalStore(subscribe, areCardsPaused, () => false), pauseCards];
}
