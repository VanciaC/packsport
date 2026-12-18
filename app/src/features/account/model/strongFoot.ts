/** US-03: the strong foot, as the API names it, with the French labels of the profile screen. */
export type StrongFoot = 'RIGHT' | 'LEFT' | 'BOTH';

/** #359: each with its picture and a line under it, like the settings of "Ma carte". */
export const STRONG_FEET: readonly {
  value: StrongFoot;
  label: string;
  detail: string;
  icon: 'boot' | 'shuffle';
  mirrored?: boolean;
}[] = [
  { value: 'RIGHT', label: 'Droit', detail: 'Tu frappes du droit', icon: 'boot' },
  { value: 'LEFT', label: 'Gauche', detail: 'Tu frappes du gauche', icon: 'boot', mirrored: true },
  { value: 'BOTH', label: 'Les deux', detail: 'À l’aise des deux pieds', icon: 'shuffle' },
];
