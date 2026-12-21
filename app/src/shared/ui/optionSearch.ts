/** Without case, accents or punctuation: "Créteil" is found by "creteil", "L’Usine" by "l usine". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * The options whose label holds every word typed, in any order ("lyon five" finds "Le Five Lyon
 * Gerland"), in their order. An empty search keeps them all.
 */
export function searchOptions<T extends { label: string }>(
  options: readonly T[],
  query: string,
): readonly T[] {
  const words = plain(query).split(' ').filter(Boolean);
  if (words.length === 0) return options;
  return options.filter((option) => {
    const label = plain(option.label);
    return words.every((word) => label.includes(word));
  });
}
