import { contrastRatio } from './palette';
import { teamColor, teamColorCodes, teamColors } from './teamColors';

test.each(teamColorCodes)('what sits on %s reaches 4.5:1 (WCAG AA)', (code) => {
  const { fill, on } = teamColors[code];
  expect(contrastRatio(on, fill)).toBeGreaterThanOrEqual(4.5);
});

test('a team without a known colour has none', () => {
  expect(teamColor(null)).toBeNull();
  expect(teamColor('MAGENTA')).toBeNull();
  expect(teamColor('BLUE')?.label).toBe('Bleu');
});
