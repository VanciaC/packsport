/** What reached the player's card since they last looked at it (US-59, #188). */
export type CardNews = { newRatings: number; newMatchCard: boolean };

/**
 * What the "NEW" sticker on "Ma carte" stands for, read out by screen readers: a new match
 * card first (the big news), else new ratings on the card already seen; null hides it.
 */
export function cardNewsLabel(news: CardNews | null | undefined): string | null {
  if (!news) return null;
  if (news.newMatchCard) return 'nouvelle carte';
  return news.newRatings > 0 ? 'nouvelles notes' : null;
}

/** Whether there is anything new to show on "Dernier match": a dot on that period. */
export function hasNews(news: CardNews | null | undefined): boolean {
  return cardNewsLabel(news) !== null;
}
