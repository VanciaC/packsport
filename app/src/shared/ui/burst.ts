/**
 * The light of a ceremony, without React: the sparks it throws out and the rays turning behind.
 * Shared by the new match card (#188) and the unlocked badges (#315).
 */

export type Spark = { x: number; y: number; size: number };

/**
 * Where the sparks of the burst fly to: evenly around the card, every other one nearer so the
 * ring looks alive, every third one bigger.
 */
export function sparks(count: number): Spark[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index * 2 * Math.PI) / count;
    const distance = index % 2 === 0 ? 200 : 150;
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      size: index % 3 === 0 ? 12 : 7,
    };
  });
}

/** The angle of each bar of light, in degrees: spread over half a turn, as each crosses the centre. */
export function rayAngles(bars: number): number[] {
  return Array.from({ length: bars }, (_, index) => (index * 180) / bars);
}
