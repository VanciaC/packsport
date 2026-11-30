/**
 * How the card shows a rating: out of 10 with one decimal ("7.1"), like the mock-ups. The API
 * sends the raw value (1 to 10) next to a converted one out of 100; the app reads the raw one,
 * so it is ready for the switch of the whole card to a 10-point scale.
 */

/** Shown in place of a value that has fewer than three raters (RG-09). */
export const HIDDEN_VALUE = '–';

/**
 * 7.14 → "7.1", 7.15 → "7.2" (half up, like the API's rounding), 8 → "8.0", null → "–".
 * Values are rounded on a whole number of tenths so 7.15 does not come out as 7.1 (in binary,
 * 7.15 is 7.1499999...).
 */
export function formatRating(value: number | null | undefined): string {
  if (value === null || value === undefined) return HIDDEN_VALUE;
  const tenths = Math.round(Number((value * 10).toPrecision(12)));
  return (tenths / 10).toFixed(1);
}
