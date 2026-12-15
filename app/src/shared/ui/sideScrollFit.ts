/** Less than this, in px, is rounding, not something left to see. */
const SLACK = 4;

/** Which sides of a sideways row hide something: where it is, how wide it is seen and in full. */
export function hiddenSides({ x, view, content }: { x: number; view: number; content: number }): {
  left: boolean;
  right: boolean;
} {
  // Not measured yet: no hint rather than one that blinks.
  if (view === 0 || content === 0) return { left: false, right: false };
  return { left: x > SLACK, right: content - view - x > SLACK };
}

/** Where an arrow leads: most of a view further, what was at the edge staying in sight. */
export function nextStop(
  { x, view, content }: { x: number; view: number; content: number },
  towards: 'left' | 'right',
): number {
  const step = view * 0.7 * (towards === 'left' ? -1 : 1);
  return Math.min(Math.max(0, x + step), Math.max(0, content - view));
}
