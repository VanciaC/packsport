import type { StrongFoot } from './strongFoot';

/**
 * "Sur le terrain" of "Mon profil" as a form (#138): what the player edits before tapping
 * "Enregistrer", for the card's sport. Without React, so the rules below are unit tested.
 */
export type PlayingDraft = {
  position: string | null;
  strongFoot: StrongFoot | null;
  atout: string | null;
  showPosition: boolean;
  showStrongFoot: boolean;
  showAtout: boolean;
};

/** What has to be sent to save a draft: only what changed, one API route per part. */
export type PlayingChanges = {
  position?: string;
  strongFoot?: StrongFoot;
  atout?: string;
  display?: { showPosition: boolean; showStrongFoot: boolean; showAtout: boolean };
};

/**
 * The changes between the saved values and the draft. Choices are only ever set (the pills
 * have no "none"), so a null in the draft is never sent; the three switches go together, as
 * PUT /api/me/card-display wants them.
 */
export function draftChanges(saved: PlayingDraft, draft: PlayingDraft): PlayingChanges {
  const changes: PlayingChanges = {};
  if (draft.position !== null && draft.position !== saved.position) {
    changes.position = draft.position;
  }
  if (draft.strongFoot !== null && draft.strongFoot !== saved.strongFoot) {
    changes.strongFoot = draft.strongFoot;
  }
  if (draft.atout !== null && draft.atout !== saved.atout) changes.atout = draft.atout;
  if (
    draft.showPosition !== saved.showPosition ||
    draft.showStrongFoot !== saved.showStrongFoot ||
    draft.showAtout !== saved.showAtout
  ) {
    changes.display = {
      showPosition: draft.showPosition,
      showStrongFoot: draft.showStrongFoot,
      showAtout: draft.showAtout,
    };
  }
  return changes;
}

/** True when "Enregistrer" and "Annuler" have something to do. */
export function hasChanges(changes: PlayingChanges): boolean {
  return Object.keys(changes).length > 0;
}
