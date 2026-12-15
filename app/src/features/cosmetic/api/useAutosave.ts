import { useEffect, useRef } from 'react';

import { same } from '../model/editor';

/** Long enough for a slider being dragged, or a few quick picks, to be saved in one go. */
const DELAY = 500;

/**
 * Saves a value a moment after it stops changing, and at once when the page closes. When it can't
 * be saved, `onFail` gets the last value that was.
 */
export function useAutosave<T>(
  value: T,
  save: (value: T) => Promise<unknown>,
  onFail: (saved: T) => void,
) {
  const saved = useRef(value);
  const sent = useRef(value);
  const latest = useRef({ value, save, onFail });
  useEffect(() => {
    latest.current = { value, save, onFail };
  });

  const flush = useRef(() => {
    const { value: next } = latest.current;
    if (same(next, sent.current)) return;
    sent.current = next;
    latest.current.save(next).then(
      () => {
        saved.current = next;
      },
      () => {
        // A newer value was sent, or is about to be: it will tell.
        if (sent.current !== next) return;
        sent.current = saved.current;
        if (same(latest.current.value, next)) latest.current.onFail(saved.current);
      },
    );
  });

  const key = JSON.stringify(value);
  useEffect(() => {
    const timer = setTimeout(() => flush.current(), DELAY);
    return () => clearTimeout(timer);
  }, [key]);
  useEffect(() => {
    const last = flush.current;
    return () => last();
  }, []);
}
