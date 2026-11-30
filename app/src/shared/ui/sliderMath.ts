/** The scale of a slider: from `min` to `max` by `step`. */
export type SliderScale = { min: number; max: number; step: number };

/**
 * The value under a finger `x` points from the left of a track `width` points wide, on the
 * nearest step. Outside the track, it sticks to the ends.
 */
export function valueAt(x: number, width: number, { min, max, step }: SliderScale): number {
  if (width <= 0) return min;
  const ratio = Math.min(1, Math.max(0, x / width));
  const raw = min + ratio * (max - min);
  return Math.min(max, Math.max(min, Math.round((raw - min) / step) * step + min));
}

/** How full the track is for `value`, from 0 to 1: the width of the coloured part. */
export function fillRatio(value: number, { min, max }: SliderScale): number {
  if (max <= min) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/** One step up or down (keyboard, screen reader), without leaving the scale. */
export function stepped(value: number, direction: 1 | -1, { min, max, step }: SliderScale): number {
  return Math.min(max, Math.max(min, value + direction * step));
}
