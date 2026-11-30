import { initials } from './initials';

test.each([
  ['Karim Benali', 'KB'],
  ['karim', 'K'],
  ['  karim   benali  ', 'KB'],
  ['Jean Pierre Martin', 'JP'],
  ['élodie durand', 'ÉD'],
  ['', '?'],
  ['   ', '?'],
])('%j gives %j', (name, expected) => {
  expect(initials(name)).toBe(expected);
});
