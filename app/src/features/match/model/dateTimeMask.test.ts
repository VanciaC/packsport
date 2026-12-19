import { maskDate, maskTime } from './dateTimeMask';

/** What the field shows after typing `keys` one by one, each keystroke masked. */
function type(mask: (typed: string, previous: string) => string, keys: string, start = '') {
  return [...keys].reduce((shown, key) => mask(shown + key, shown), start);
}

/** What the field shows after pressing backspace `times` times. */
function erase(mask: (typed: string, previous: string) => string, start: string, times: number) {
  let shown = start;
  for (let i = 0; i < times; i++) shown = mask(shown.slice(0, -1), shown);
  return shown;
}

describe('maskTime', () => {
  test('digits only: the colon is put in after the hour', () => {
    expect(type(maskTime, '1')).toBe('1');
    expect(type(maskTime, '19')).toBe('19:');
    expect(type(maskTime, '1930')).toBe('19:30');
  });

  test('no more than four digits', () => {
    expect(type(maskTime, '193045')).toBe('19:30');
  });

  test('an hour starting with 3 to 9 has one digit', () => {
    expect(type(maskTime, '930')).toBe('09:30');
  });

  test('a one-digit hour closed by the player', () => {
    expect(maskTime('9:', '9')).toBe('09:');
    expect(maskTime('9h30', '')).toBe('09:30');
  });

  test('a colon typed after the hour is kept once', () => {
    expect(maskTime('19::', '19:')).toBe('19:');
  });

  test('a pasted or prefilled value is read as is', () => {
    expect(maskTime('19h30', '')).toBe('19:30');
    expect(maskTime('19:30', '')).toBe('19:30');
  });

  test('erasing goes back through the colon', () => {
    expect(erase(maskTime, '19:30', 1)).toBe('19:3');
    expect(erase(maskTime, '19:30', 2)).toBe('19');
    expect(erase(maskTime, '19:30', 3)).toBe('1');
    expect(erase(maskTime, '19:30', 4)).toBe('');
  });
});

describe('maskDate', () => {
  test('digits only: the slashes are put in after the day and the month', () => {
    expect(type(maskDate, '19')).toBe('19/');
    expect(type(maskDate, '1912')).toBe('19/12/');
    expect(type(maskDate, '19122026')).toBe('19/12/2026');
  });

  test('no more than eight digits', () => {
    expect(type(maskDate, '1912202699')).toBe('19/12/2026');
  });

  test('a day starting with 4 to 9, a month starting with 2 to 9, have one digit', () => {
    expect(type(maskDate, '9')).toBe('09/');
    expect(type(maskDate, '193')).toBe('19/03/');
    expect(type(maskDate, '932026')).toBe('09/03/2026');
  });

  test('a one-digit day or month closed by the player', () => {
    expect(maskDate('1/', '1')).toBe('01/');
    expect(maskDate('01/1/', '01/1')).toBe('01/01/');
    expect(maskDate('1/1/2026', '')).toBe('01/01/2026');
  });

  test('a day of 1 to 3, a month of 1, wait for their second digit', () => {
    expect(type(maskDate, '3')).toBe('3');
    expect(type(maskDate, '311')).toBe('31/1');
    expect(type(maskDate, '3110')).toBe('31/10/');
  });

  test('a pasted or prefilled value is read as is', () => {
    expect(maskDate('19/12/2026', '')).toBe('19/12/2026');
  });

  test('erasing goes back through the slashes', () => {
    expect(erase(maskDate, '19/12/2026', 4)).toBe('19/12');
    expect(erase(maskDate, '19/12/2026', 5)).toBe('19/1');
    expect(erase(maskDate, '19/12/2026', 6)).toBe('19');
  });
});
