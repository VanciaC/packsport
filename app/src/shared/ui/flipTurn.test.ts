import { draggedTurn, showsBack } from './flipTurn';

describe('showsBack', () => {
  it('alternates at every half turn, both ways', () => {
    expect([-2, -1, 0, 1, 2, 3].map(showsBack)).toEqual([false, true, false, true, false, true]);
  });
});

describe('draggedTurn', () => {
  it('follows the finger, a whole width for a half turn', () => {
    expect(draggedTurn(0, 100, 400, 0)).toBe(0.25);
    expect(draggedTurn(1, -100, 400, 1)).toBe(0.75);
  });

  it('stops at the next face on either side', () => {
    expect(draggedTurn(0, 900, 400, 0)).toBe(1);
    expect(draggedTurn(0, -900, 400, 0)).toBe(-1);
  });

  it('stays in place before the card is measured', () => {
    expect(draggedTurn(1, 50, 0, 1)).toBe(1);
  });
});
