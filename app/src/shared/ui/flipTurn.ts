/**
 * The angle of a card that turns over (`FlipCard`), counted in half turns: 0 is the front, 1 the
 * back, 2 the front again, -1 the back reached the other way. Never brought back to 0 or 1, so
 * the card can keep turning the way it was swiped. Pure, so it is tested without a screen.
 */

/** True when this many half turns show the back. */
export function showsBack(turn: number): boolean {
  return Math.abs(turn % 2) === 1;
}

/**
 * Where the card is while a finger drags it: it follows the finger, a whole width for a half
 * turn, and never goes past the face on either side of the one it rests on.
 */
export function draggedTurn(from: number, dx: number, width: number, rest: number): number {
  if (width <= 0) return from;
  return Math.min(rest + 1, Math.max(rest - 1, from + dx / width));
}
