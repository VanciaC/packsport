/** US-03: the strong foot, as the API names it, with the French labels of the profile screen. */
export type StrongFoot = 'RIGHT' | 'LEFT' | 'BOTH';

export const STRONG_FEET: readonly { value: StrongFoot; label: string }[] = [
  { value: 'RIGHT', label: 'Droit' },
  { value: 'LEFT', label: 'Gauche' },
  { value: 'BOTH', label: 'Les deux' },
];
