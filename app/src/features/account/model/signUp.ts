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
  /** #183: null for "Non défini", which the player can set later in "Réglages". */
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

/** One rule of the password policy, and whether the password meets it (#369). */
export type PasswordRule = { label: string; met: boolean };

/**
 * The password policy, rule by rule, as the player sees it under the field (#369): the four
 * rules always, so they can be ticked one by one, and the maximum only once it is broken.
 */
export function passwordRules(password: string): PasswordRule[] {
  const length = [...password].length;
  const rules: PasswordRule[] = [
    { label: `${PASSWORD_MIN} caractères minimum`, met: length >= PASSWORD_MIN },
    { label: 'une lettre', met: /\p{L}/u.test(password) },
    { label: 'un chiffre', met: /\p{Nd}/u.test(password) },
    // Special: neither a letter, a digit nor a space, as the API counts it.
    { label: 'un caractère spécial', met: /[^\p{L}\p{Nd}\s]/u.test(password) },
  ];
  if (length > PASSWORD_MAX)
    rules.splice(1, 0, { label: `${PASSWORD_MAX} caractères maximum`, met: false });
  return rules;
}

/** What the password still lacks, e.g. ["8 caractères minimum", "un chiffre"]; empty when valid. */
export function passwordMissing(password: string): string[] {
  return passwordRules(password)
    .filter((rule) => !rule.met)
    .map((rule) => rule.label);
}

/** What is wrong with each field of the form, null where it is fine (#369). */
export type SignUpErrors = {
  email: string | null;
  name: string | null;
  password: string | null;
  confirmation: string | null;
};

/**
 * What to fix, field by field (#369): shown in red on each field once the player tried to send
 * the form, so they never wonder why the account is not created.
 */
export function signUpErrors({
  email,
  password,
  confirmation,
  nickname,
  fullName,
}: SignUpForm): SignUpErrors {
  const missing = passwordMissing(password);
  return {
    email: /^\S+@\S+\.\S+$/.test(email.trim()) ? null : 'Indique une adresse email valide.',
    name: nameProblem(nickname, fullName),
    password: missing.length > 0 ? `Ton mot de passe doit avoir ${missing.join(', ')}.` : null,
    confirmation:
      confirmation === ''
        ? 'Confirme ton mot de passe.'
        : confirmationProblem(password, confirmation),
  };
}

function nameProblem(nickname: string, fullName: string): string | null {
  if (!nickname.trim() && !fullName.trim()) return 'Indique un pseudo ou ton nom.';
  if (nickname.trim().length > NICKNAME_MAX)
    return `Ton pseudo fait ${NICKNAME_MAX} caractères maximum.`;
  if (fullName.trim().length > FULL_NAME_MAX)
    return `Ton nom fait ${FULL_NAME_MAX} caractères maximum.`;
  return null;
}

/** Why the form can't be sent yet, the first field to fix, or null. */
export function signUpProblem(form: SignUpForm): string | null {
  const errors = signUpErrors(form);
  return errors.email ?? errors.name ?? errors.password ?? errors.confirmation;
}
