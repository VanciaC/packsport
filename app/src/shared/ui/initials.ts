/**
 * Up to two capital letters for an avatar without a photo: the first letters of the first two
 * words ("Karim Benali" → "KB", "karim" → "K"). Accents stay ("Élodie" → "É"); an empty name
 * gives "?".
 */
export function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 2)
    // Array.from splits by character, not UTF-16 unit, so an emoji or rare letter stays whole.
    .map((word) => Array.from(word)[0].toLocaleUpperCase('fr'));
  return letters.length > 0 ? letters.join('') : '?';
}
