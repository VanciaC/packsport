/**
 * #270, without React: a team invited as the opponent of a leisure match ticks who played.
 * A team rarely has its whole squad on the app: guests make up the format.
 */

/** What the button says while ticking, or why it can't be sent yet. */
export function tickStatus(
  ticked: number,
  playersPerSide: number,
  maxSubstitutes: number,
): { ready: boolean; text: string } {
  const max = playersPerSide + maxSubstitutes;
  if (ticked === 0) return { ready: false, text: 'Coche au moins un joueur.' };
  if (ticked > max) {
    return { ready: false, text: `${max} joueurs maximum, remplaçants compris.` };
  }
  const guests = playersPerSide - ticked;
  const played = `${ticked} joueur${ticked > 1 ? 's' : ''}`;
  return {
    ready: true,
    text:
      guests > 0
        ? `${played} + ${guests} invité${guests > 1 ? 's' : ''} pour faire ${playersPerSide}.`
        : `${played} ont joué.`,
  };
}

/** "Réponds avant mar. 16 déc., 13:44": how long the team has. */
export function answerByText(answerBy: string | null | undefined, when: (at: string) => string) {
  return answerBy ? `Réponds avant ${when(answerBy)}` : null;
}
