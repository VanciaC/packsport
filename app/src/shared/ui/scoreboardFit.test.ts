import {
  CENTER_GAP,
  CREST_GAP,
  MIN_TEXT_WIDTH,
  ROUNDING_ROOM,
  scoreboardSideWidth,
  WIDE_CREST,
} from './scoreboardFit';

const OUTSIDE_TEXT = WIDE_CREST + CREST_GAP;

describe('scoreboardSideWidth', () => {
  test('is unknown until the names and the board are measured', () => {
    expect(scoreboardSideWidth({ names: [200, undefined], board: 1100, center: 120 })).toBe(
      undefined,
    );
    expect(scoreboardSideWidth({ names: [200, 150], board: undefined, center: 120 })).toBe(
      undefined,
    );
  });

  test('gives both sides the width of the longer name, with room for the rounding', () => {
    expect(scoreboardSideWidth({ names: [310.4, 150], board: 1100, center: 120 })).toBe(
      Math.ceil(OUTSIDE_TEXT + 310.4 + ROUNDING_ROOM),
    );
  });

  test('keeps room for the details and the tag under a short name', () => {
    expect(scoreboardSideWidth({ names: [40, 60], board: 1100, center: 120 })).toBe(
      OUTSIDE_TEXT + MIN_TEXT_WIDTH,
    );
  });

  test('takes half of what the score leaves when the board is too narrow', () => {
    const board = 700;
    const center = 120;
    expect(scoreboardSideWidth({ names: [500, 480], board, center })).toBe(
      Math.floor((board - center - 2 * CENTER_GAP) / 2),
    );
  });
});
