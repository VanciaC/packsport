/**
 * The buttons of a rating sheet (#245, #246): a rating already validated is locked, with "Modifier"
 * instead of "Valider"; once unlocked, "Valider" waits for a slider (or the signature) to move,
 * since sending the same values again would change nothing. A first rating can be validated as
 * it is.
 */
export function sheetState(
  validated: boolean,
  editing: boolean,
  changed: boolean,
): { locked: boolean; canValidate: boolean } {
  const locked = validated && !editing;
  return { locked, canValidate: !locked && (!validated || changed) };
}
