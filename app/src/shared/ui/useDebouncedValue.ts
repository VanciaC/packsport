import { useEffect, useState } from 'react';

/**
 * `value`, once it has stopped changing for `delayMs`: a search waits for the player to pause
 * typing instead of asking the API at every key.
 */
export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
