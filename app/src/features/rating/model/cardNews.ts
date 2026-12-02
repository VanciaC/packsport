/** What reached the player's card since they last looked at it (US-59, #188). */
export type CardNews = { newRatings: number; newMatchCard: boolean };

/**
 * The count on "Ma carte": the new ratings, or 1 for a new match card whose ratings were already
 * counted (a match that just unlocked, RG-04). 0 hides the badge.
 */
export function cardBadge(news: CardNews | null | undefined): number {
  if (!news) return 0;
  if (news.newRatings > 0) return news.newRatings;
  return news.newMatchCard ? 1 : 0;
}

/** Whether there is anything new to show on "Dernier match": a dot on that period. */
export function hasNews(news: CardNews | null | undefined): boolean {
  return cardBadge(news) > 0;
}
