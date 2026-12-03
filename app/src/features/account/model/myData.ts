/** US-06: what the player types to delete their account, checked before asking the API. */
export function deletionProblem(password: string): string | null {
  return password === '' ? 'Tape ton mot de passe pour confirmer.' : null;
}

/** "packsport-donnees-2026-12-03.json": the name of the downloaded export. */
export function exportFileName(now: Date): string {
  return `packsport-donnees-${now.toISOString().slice(0, 10)}.json`;
}
