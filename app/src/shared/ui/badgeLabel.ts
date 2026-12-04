/** "Mon Pack, nouvelle carte": what a "NEW" sticker says, read out since the sticker is hidden. */
export function withNews(label: string, news: string | null | undefined): string {
  return news ? `${label}, ${news}` : label;
}

/** "Noter, 4 à faire": the count read out with the label, since the badge itself is hidden. */
export function withCount(label: string, count: number): string {
  return count > 0 ? `${label}, ${count} à faire` : label;
}
