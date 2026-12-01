/** Under this many hours left, a countdown turns urgent (red, beating). */
export const URGENT_HOURS = 12;

/**
 * The time left until a moment, for a countdown badge (#153, #45): "71 h" or "45 min", whether
 * it is urgent (under 12 h), and `closed` once the moment has passed.
 */
export function countdown(
  until: string,
  now: Date = new Date(),
): { left: string; urgent: boolean; closed: boolean } {
  const minutes = Math.max(0, Math.floor((Date.parse(until) - now.getTime()) / 60_000));
  return {
    left: minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h`,
    urgent: minutes < URGENT_HOURS * 60,
    closed: minutes === 0,
  };
}
