import type { DeclaredSex } from './sex';
import type { StrongFoot } from './strongFoot';

/**
 * The "Mon profil" form (#138): what the player edits before tapping "Enregistrer": their
 * identity (US-03: nickname, real name, tag), then position, strong foot and atout for the
 * card's sport, and what the card shows. Without React, so the rules below are unit tested.
 */
export type ProfileDraft = {
  /** Empty when the player has none: the inputs hold strings. */
  nickname: string;
  fullName: string;
  tag: string;
  position: string | null;
  strongFoot: StrongFoot | null;
  atout: string | null;
  showPosition: boolean;
  showStrongFoot: boolean;
  showAtout: boolean;
  /** US-25: the man-of-the-match titles on the card. */
  showManOfTheMatch: boolean;
  /** #183: null while not defined; once saved, it can no longer change. */
  sex: DeclaredSex | null;
};

/** What has to be sent to save a draft: only what changed, one API route per part. */
export type ProfileChanges = {
  identity?: { nickname: string; fullName: string; tag: string };
  sex?: DeclaredSex;
  position?: string;
  strongFoot?: StrongFoot;
  atout?: string;
  display?: {
    showPosition: boolean;
    showStrongFoot: boolean;
    showAtout: boolean;
    showManOfTheMatch: boolean;
  };
};

/** The API's limits (Player.NICKNAME_MAX_LENGTH, FULL_NAME_MAX_LENGTH, TAG_LENGTH). */
export const NICKNAME_MAX = 30;
export const FULL_NAME_MAX = 60;
const TAG_FORMAT = /^[A-Z0-9]{3}$/;

/** The identity as the API will store it: names trimmed, tag in capitals. */
function identityOf(draft: ProfileDraft) {
  return {
    nickname: draft.nickname.trim(),
    fullName: draft.fullName.trim(),
    tag: draft.tag.trim().toUpperCase(),
  };
}

/**
 * The changes between the saved values and the draft. Choices are only ever set (the pills
 * have no "none"), so a null in the draft is never sent; the three switches go together, as
 * PUT /api/me/card-display wants them; the identity goes whole, as PUT /api/me/identity wants it.
 */
export function draftChanges(saved: ProfileDraft, draft: ProfileDraft): ProfileChanges {
  const changes: ProfileChanges = {};
  const before = identityOf(saved);
  const after = identityOf(draft);
  if (
    after.nickname !== before.nickname ||
    after.fullName !== before.fullName ||
    after.tag !== before.tag
  ) {
    changes.identity = after;
  }
  // Set once (#183): only sent while the saved value is still not defined.
  if (saved.sex === null && draft.sex !== null) changes.sex = draft.sex;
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
    draft.showAtout !== saved.showAtout ||
    draft.showManOfTheMatch !== saved.showManOfTheMatch
  ) {
    changes.display = {
      showPosition: draft.showPosition,
      showStrongFoot: draft.showStrongFoot,
      showAtout: draft.showAtout,
      showManOfTheMatch: draft.showManOfTheMatch,
    };
  }
  return changes;
}

/** True when "Enregistrer" and "Annuler" have something to do. */
export function hasChanges(changes: ProfileChanges): boolean {
  return Object.keys(changes).length > 0;
}

/**
 * Why the identity can't be saved, in the player's words, or null: the sign-up rules, checked
 * before sending (the API checks them again, and whether the handle is free).
 */
export function identityProblem(draft: ProfileDraft): string | null {
  const { nickname, fullName, tag } = identityOf(draft);
  if (!nickname && !fullName) return 'Indique un pseudo ou ton nom.';
  if (nickname.length > NICKNAME_MAX) return `Ton pseudo fait ${NICKNAME_MAX} caractères maximum.`;
  if (fullName.length > FULL_NAME_MAX) return `Ton nom fait ${FULL_NAME_MAX} caractères maximum.`;
  if (!TAG_FORMAT.test(tag)) return 'Ton tag fait 3 lettres ou chiffres.';
  return null;
}

/** "Zizou#K7Q": the handle the draft gives, as other players will find it. */
export function draftHandle(draft: ProfileDraft): string {
  const { nickname, fullName, tag } = identityOf(draft);
  return `${nickname || fullName}#${tag}`;
}
