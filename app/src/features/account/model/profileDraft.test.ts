import {
  draftChanges,
  draftHandle,
  hasChanges,
  identityProblem,
  type ProfileDraft,
} from './profileDraft';

const saved: ProfileDraft = {
  nickname: 'Zizou',
  fullName: '',
  tag: 'K7Q',
  position: 'MIDFIELDER',
  strongFoot: 'RIGHT',
  atout: null,
  showPosition: true,
  showStrongFoot: true,
  showAtout: true,
  showManOfTheMatch: true,
  sex: null,
};

describe('draftChanges', () => {
  test('the sex is sent once, while not defined (#183)', () => {
    expect(draftChanges(saved, { ...saved, sex: 'WOMAN' })).toEqual({ sex: 'WOMAN' });
    const declared = { ...saved, sex: 'WOMAN' as const };
    expect(draftChanges(declared, { ...declared, sex: 'MAN' })).toEqual({});
  });

  test('nothing changed, nothing to send', () => {
    const changes = draftChanges(saved, { ...saved });
    expect(changes).toEqual({});
    expect(hasChanges(changes)).toBe(false);
  });

  test('only the choices that changed', () => {
    expect(draftChanges(saved, { ...saved, strongFoot: 'LEFT', atout: 'WALL' })).toEqual({
      strongFoot: 'LEFT',
      atout: 'WALL',
    });
  });

  test('a choice set back to the saved value is not sent', () => {
    expect(draftChanges(saved, { ...saved, position: 'MIDFIELDER' })).toEqual({});
  });

  test('the three switches go together when one changes', () => {
    expect(draftChanges(saved, { ...saved, showAtout: false })).toEqual({
      display: {
        showPosition: true,
        showStrongFoot: true,
        showAtout: false,
        showManOfTheMatch: true,
      },
    });
  });

  test('never sends an empty choice', () => {
    expect(draftChanges({ ...saved, atout: 'WALL' }, { ...saved, atout: null })).toEqual({});
  });

  test('the identity goes whole, trimmed, the tag in capitals', () => {
    expect(draftChanges(saved, { ...saved, fullName: ' Zinedine Zidane ', tag: 'k7q' })).toEqual({
      identity: { nickname: 'Zizou', fullName: 'Zinedine Zidane', tag: 'K7Q' },
    });
  });

  test('spaces or case alone change nothing', () => {
    expect(draftChanges(saved, { ...saved, nickname: 'Zizou ', tag: 'k7q' })).toEqual({});
  });
});

describe('identityProblem', () => {
  test('the sign-up rules, in the player’s words', () => {
    expect(identityProblem(saved)).toBeNull();
    expect(identityProblem({ ...saved, nickname: ' ', fullName: '' })).toBe(
      'Indique un pseudo ou ton nom.',
    );
    expect(identityProblem({ ...saved, nickname: 'x'.repeat(31) })).toBe(
      'Ton pseudo fait 30 caractères maximum.',
    );
    expect(identityProblem({ ...saved, tag: 'K7' })).toBe('Ton tag fait 3 lettres ou chiffres.');
    expect(identityProblem({ ...saved, tag: 'K-Q' })).toBe('Ton tag fait 3 lettres ou chiffres.');
  });
});

describe('draftHandle', () => {
  test('the nickname, else the name, with the tag in capitals', () => {
    expect(draftHandle({ ...saved, tag: 'abc' })).toBe('Zizou#ABC');
    expect(draftHandle({ ...saved, nickname: '', fullName: 'Zinedine Zidane' })).toBe(
      'Zinedine Zidane#K7Q',
    );
  });
});
