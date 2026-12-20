/** "Mon Pack, nouvelle carte": what a "NEW" sticker says, read out since the sticker is hidden. */
export function withNews(label: string, news: string | null | undefined): string {
  return news ? `${label}, ${news}` : label;
}
