import * as SecureStore from 'expo-secure-store';

/**
 * Where the "Enregistrer un match" draft is kept on iOS and Android (#153), one per player of the
 * device. SecureStore is already in the app for the session; a draft is a few players, well
 * within what it holds. The web version is draftStorage.web.ts.
 */
const key = (playerId: string) => `packsport.match-draft.${playerId}`;

export async function loadDraftText(playerId: string): Promise<string | null> {
  return SecureStore.getItemAsync(key(playerId));
}

export async function saveDraftText(playerId: string, text: string): Promise<void> {
  await SecureStore.setItemAsync(key(playerId), text);
}

export async function clearDraftText(playerId: string): Promise<void> {
  await SecureStore.deleteItemAsync(key(playerId));
}
