/**
 * The arrow keys on the "Noter" screen (#228), on the web: left for the player before, right for
 * the one after. Never while the player types or adjusts something, nor with a modifier held
 * (Alt+Left goes back in the browser).
 */
export type KeyTarget = {
  tagName?: string;
  isContentEditable?: boolean;
  /** The element's `role` attribute: a slider or a text field keeps its arrows. */
  role?: string | null;
};

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const ARROW_ROLES = new Set([
  'slider',
  'textbox',
  'spinbutton',
  'combobox',
  'listbox',
  'radiogroup',
]);

/** -1 for the player before, 1 for the one after, 0 when the key is not for us. */
export function keyboardStep(key: string, target: KeyTarget | null, modifier: boolean): -1 | 0 | 1 {
  if (modifier) return 0;
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return 0;
  if (target) {
    if (target.isContentEditable) return 0;
    if (target.tagName && TYPING_TAGS.has(target.tagName.toUpperCase())) return 0;
    if (target.role && ARROW_ROLES.has(target.role)) return 0;
  }
  return key === 'ArrowLeft' ? -1 : 1;
}
