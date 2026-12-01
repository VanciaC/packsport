/** Web version of draftStorage.ts: the draft in localStorage, one per player of the browser. */
const key = (playerId: string) => `packsport.match-draft.${playerId}`;

export async function loadDraftText(playerId: string): Promise<string | null> {
  try {
    return window.localStorage.getItem(key(playerId));
  } catch {
    // Private browsing or blocked storage: no draft.
    return null;
  }
}

export async function saveDraftText(playerId: string, text: string): Promise<void> {
  try {
    window.localStorage.setItem(key(playerId), text);
  } catch {
    // The form still works; only the draft is lost.
  }
}

export async function clearDraftText(playerId: string): Promise<void> {
  try {
    window.localStorage.removeItem(key(playerId));
  } catch {
    // Nothing to clear.
  }
}
