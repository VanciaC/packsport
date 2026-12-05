/**
 * How many players rating still waits for (#244): it closes as soon as every player of the match
 * has rated or skipped each teammate and rated their own side; otherwise at the end of the 72
 * hours. The app gives the number only, never who. Pure, without React.
 */

/** "1 joueur", "2 joueurs". */
export function playersLeftText(count: number): string {
  return `${count} joueur${count > 1 ? 's' : ''}`;
}

/**
 * The title of the banner, or null once nobody is left (rating is then closed).
 *
 * @param others  the other players who have not finished
 * @param finished the logged-in player has finished
 */
export function waitingTitle(others: number, finished: boolean): string | null {
  if (others <= 0) return finished ? null : 'Il ne manque plus que toi';
  const who = playersLeftText(others);
  return finished ? `Encore ${who} à finir` : `Encore toi et ${who}`;
}
