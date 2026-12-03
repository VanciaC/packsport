/**
 * #244: rating closes as soon as every player with an account has finished. The match then
 * leaves the list of matches to rate before its deadline: that is how the app tells an early
 * closure ("tout le monde a voté") from the end of the 72 hours.
 */
export function closedEarly<T extends { matchId?: string; closesAt?: string }>(
  before: T[],
  after: T[],
  now: Date,
): T[] {
  const still = new Set(after.map((match) => match.matchId));
  return before.filter(
    (match) =>
      !still.has(match.matchId) &&
      match.closesAt !== undefined &&
      new Date(match.closesAt).getTime() > now.getTime(),
  );
}
