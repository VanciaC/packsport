/**
 * Grammatical agreement with a player's sex (#183). The API gives MAN, WOMAN, or nothing when
 * the player did not say: then, as for a man, the masculine is used.
 */
export type Sex = 'MAN' | 'WOMAN' | null | undefined;

/** About one player: the feminine for a woman, the masculine otherwise ("Noté" / "Notée"). */
export function agree(sex: Sex, masculine: string, feminine: string): string {
  return sex === 'WOMAN' ? feminine : masculine;
}

/**
 * About a group of players, as French grammar does it: the feminine only when every one of
 * them is a woman ("11 joueuses"); one man, one player who did not say, or nobody at all, and
 * the masculine wins ("11 joueurs").
 */
export function agreeAll(sexes: readonly Sex[], masculine: string, feminine: string): string {
  return sexes.length > 0 && sexes.every((sex) => sex === 'WOMAN') ? feminine : masculine;
}
