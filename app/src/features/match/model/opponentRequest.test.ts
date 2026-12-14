import { answerByText, tickStatus } from './opponentRequest';

describe('tickStatus (#270)', () => {
  it('needs one ticked, and makes up the format with guests', () => {
    expect(tickStatus(0, 5, 2)).toEqual({ ready: false, text: 'Coche au moins un joueur.' });
    expect(tickStatus(3, 5, 2)).toEqual({
      ready: true,
      text: '3 joueurs + 2 invités pour faire 5.',
    });
    expect(tickStatus(4, 5, 2).text).toBe('4 joueurs + 1 invité pour faire 5.');
  });

  it('allows the substitutes, no more', () => {
    expect(tickStatus(5, 5, 2).ready).toBe(true);
    expect(tickStatus(7, 5, 2).ready).toBe(true);
    expect(tickStatus(8, 5, 2)).toEqual({
      ready: false,
      text: '7 joueurs maximum, remplaçants compris.',
    });
  });
});

describe('answerByText', () => {
  it('says until when, or nothing', () => {
    expect(answerByText('2026-12-16T12:00:00Z', () => 'mar. 16 déc.')).toBe(
      'Réponds avant mar. 16 déc.',
    );
    expect(answerByText(null, () => 'x')).toBeNull();
  });
});
