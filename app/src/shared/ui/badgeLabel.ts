/** "Ma carte, 3 nouveautés": what a badge of news says, read out since the badge is hidden. */
export function withNews(label: string, count: number): string {
  if (count <= 0) return label;
  return `${label}, ${count} ${count > 1 ? 'nouveautés' : 'nouveauté'}`;
}

/** "Noter, 4 à faire": the count read out with the label, since the badge itself is hidden. */
export function withCount(label: string, count: number): string {
  return count > 0 ? `${label}, ${count} à faire` : label;
}
