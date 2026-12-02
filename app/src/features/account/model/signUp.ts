import type { DeclaredSex } from './sex';

/**
 * The sign-up rules on the app side (US-01, #18), in the player's words. The API checks the
 * same ones (PasswordPolicy, RegisterRequest); checking first spares a refused request and
 * says what to fix while typing.
 */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;
export const NICKNAME_MAX = 30;
export const FULL_NAME_MAX = 60;

export type SignUpForm = {
  email: string;
  password: string;
  /** The password typed again (#182): checked here only, never sent. */
  confirmation: string;
  nickname: string;
  fullName: string;
  /** #183: null for "Non défini", which the player can set later in "Mon profil". */
  sex: DeclaredSex | null;
};

/**
 * Under the confirmation field (#182): "differs" once something is typed there and it is not
 * the password; nothing while it is empty, so the player is not told off before typing.
 */
export function confirmationProblem(password: string, confirmation: string): string | null {
  if (confirmation === '' || confirmation === password) return null;
  return 'Les deux mots de passe sont différents.';
}

/**
 * What the password still lacks, e.g. ["8 caractères minimum", "un chiffre"]: shown under the
 * field so the player sees the rules met one by one. Empty when the password is valid.
 */
export function passwordMissing(password: string): string[] {
  const missing: string[] = [];
  const length = [...password].length;
  if (length < PASSWORD_MIN) missing.push(`${PASSWORD_MIN} caractères minimum`);
  if (length > PASSWORD_MAX) missing.push(`${PASSWORD_MAX} caractères maximum`);
  if (!/\p{L}/u.test(password)) missing.push('une lettre');
  if (!/\p{Nd}/u.test(password)) missing.push('un chiffre');
  // Special: neither a letter, a digit nor a space, as the API counts it.
  if (!/[^\p{L}\p{Nd}\s]/u.test(password)) missing.push('un caractère spécial');
  return missing;
}

/** Why the form can't be sent yet, or null. */
export function signUpProblem({
  email,
  password,
  confirmation,
  nickname,
  fullName,
}: SignUpForm): string | null {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Indique une adresse email valide.';
  if (!nickname.trim() && !fullName.trim()) return 'Indique un pseudo ou ton nom.';
  if (nickname.trim().length > NICKNAME_MAX) {
    return `Ton pseudo fait ${NICKNAME_MAX} caractères maximum.`;
  }
  if (fullName.trim().length > FULL_NAME_MAX) {
    return `Ton nom fait ${FULL_NAME_MAX} caractères maximum.`;
  }
  const missing = passwordMissing(password);
  if (missing.length > 0) return `Ton mot de passe doit avoir ${missing.join(', ')}.`;
  if (confirmation === '') return 'Confirme ton mot de passe.';
  return confirmationProblem(password, confirmation);
}
