import type { Sex } from '@/shared/grammar';

/** #183: what the player can say, as the API names it. "Non défini" is the absence of a value. */
export type DeclaredSex = 'MAN' | 'WOMAN';

export const SEXES: readonly { value: DeclaredSex; label: string }[] = [
  { value: 'MAN', label: 'Homme' },
  { value: 'WOMAN', label: 'Femme' },
];

/** What "Mon identité" shows: "Femme", "Homme", or null when not defined (nothing shown). */
export function sexLabel(sex: Sex): string | null {
  return SEXES.find((option) => option.value === sex)?.label ?? null;
}
