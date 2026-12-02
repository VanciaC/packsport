import { agree, agreeAll } from './grammar';

describe('agree', () => {
  it('uses the feminine for a woman only', () => {
    expect(agree('WOMAN', 'Noté', 'Notée')).toBe('Notée');
    expect(agree('MAN', 'Noté', 'Notée')).toBe('Noté');
  });

  it('stays masculine when the player did not say', () => {
    expect(agree(null, 'Noté', 'Notée')).toBe('Noté');
    expect(agree(undefined, 'Noté', 'Notée')).toBe('Noté');
  });
});

describe('agreeAll', () => {
  it('uses the feminine when every one is a woman', () => {
    expect(agreeAll(['WOMAN', 'WOMAN'], 'joueurs', 'joueuses')).toBe('joueuses');
  });

  it('one man, or one who did not say, and the masculine wins', () => {
    expect(agreeAll(['WOMAN', 'MAN'], 'joueurs', 'joueuses')).toBe('joueurs');
    expect(agreeAll(['WOMAN', null], 'joueurs', 'joueuses')).toBe('joueurs');
  });

  it('an empty group is masculine', () => {
    expect(agreeAll([], 'joueurs', 'joueuses')).toBe('joueurs');
  });
});
