/**
 * The date and time fields of a match (#370): a phone's number pad has neither ":" nor "/", so
 * the player types digits only and the separators are put in for them: `1930` shows `19:30`,
 * `19122026` shows `19/12/2026`. Without React, so the rules are unit tested.
 */

/** "HH:MM" from what the field now holds, given what it held before the keystroke. */
export function maskTime(typed: string, previous = ''): string {
  let digits = onlyDigits(typed);
  // "9:" or "9h": a one-digit hour the player closed; 3 to 9 can only start one.
  if (/^\d\D/.test(typed) || /^[3-9]/.test(digits)) digits = `0${digits}`;
  return join(digits.slice(0, 4), [2], ':', isDeleting(typed, previous));
}

/** "JJ/MM/AAAA" from what the field now holds, given what it held before the keystroke. */
export function maskDate(typed: string, previous = ''): string {
  let digits = onlyDigits(typed);
  // A one-digit day the player closed ("9/"), or one that can't have a second digit (4 to 9).
  if (/^\d\D/.test(typed) || /^[4-9]/.test(digits)) digits = `0${digits}`;
  // The same for the month, once the day is complete.
  const month = digits.slice(2);
  if (/^\d{1,2}\D\d\D/.test(typed) || /^[2-9]/.test(month)) {
    digits = `${digits.slice(0, 2)}0${month}`;
  }
  return join(digits.slice(0, 8), [2, 4], '/', isDeleting(typed, previous));
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** A shorter value is a deletion: no separator is added back then, or it could not be erased. */
function isDeleting(typed: string, previous: string): boolean {
  return typed.length < previous.length;
}

/**
 * The digits with `separator` after each cut they go past; a separator right at the end of
 * what is typed too, so the next digit lands after it, except while deleting.
 */
function join(digits: string, cuts: readonly number[], separator: string, deleting: boolean) {
  let out = '';
  let from = 0;
  for (const cut of cuts) {
    if (digits.length < cut) break;
    out += digits.slice(from, cut);
    from = cut;
    if (digits.length > cut || !deleting) out += separator;
  }
  return out + digits.slice(from);
}
