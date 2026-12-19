import {
  confirmationProblem,
  passwordMissing,
  passwordRules,
  signUpErrors,
  signUpProblem,
} from './signUp';

const valid = {
  email: 'zizou@example.test',
  password: 'Zizou-1998',
  confirmation: 'Zizou-1998',
  nickname: 'Zizou',
  fullName: '',
  sex: null,
};

describe('passwordMissing', () => {
  test('nothing for a valid password', () => {
    expect(passwordMissing('Zizou-1998')).toEqual([]);
  });

  test('each rule the password breaks', () => {
    expect(passwordMissing('abc')).toEqual([
      '8 caractères minimum',
      'un chiffre',
      'un caractère spécial',
    ]);
    expect(passwordMissing('12345678!')).toEqual(['une lettre']);
  });

  test('a space is not a special character, an accent is a letter', () => {
    expect(passwordMissing('éléphant 12')).toEqual(['un caractère spécial']);
  });
});

describe('confirmationProblem', () => {
  test('nothing while empty or equal', () => {
    expect(confirmationProblem('Zizou-1998', '')).toBeNull();
    expect(confirmationProblem('Zizou-1998', 'Zizou-1998')).toBeNull();
  });

  test('says when the two differ', () => {
    expect(confirmationProblem('Zizou-1998', 'Zizou-1989')).toBe(
      'Les deux mots de passe sont différents.',
    );
  });
});

describe('signUpProblem', () => {
  test('null when the form can be sent', () => {
    expect(signUpProblem(valid)).toBeNull();
    expect(signUpProblem({ ...valid, nickname: '', fullName: 'Zinedine Zidane' })).toBeNull();
  });

  test('the first thing to fix', () => {
    expect(signUpProblem({ ...valid, email: 'zizou' })).toBe('Indique une adresse email valide.');
    expect(signUpProblem({ ...valid, nickname: ' ' })).toBe('Indique un pseudo ou ton nom.');
    expect(signUpProblem({ ...valid, password: 'zizou1998' })).toBe(
      'Ton mot de passe doit avoir un caractère spécial.',
    );
  });

  test('the password must be typed twice, the same (#182)', () => {
    expect(signUpProblem({ ...valid, confirmation: '' })).toBe('Confirme ton mot de passe.');
    expect(signUpProblem({ ...valid, confirmation: 'Zizou-1999' })).toBe(
      'Les deux mots de passe sont différents.',
    );
  });
});

describe('passwordRules (#369)', () => {
  test('the four rules, each ticked when met', () => {
    expect(passwordRules('zizou1998')).toEqual([
      { label: '8 caractères minimum', met: true },
      { label: 'une lettre', met: true },
      { label: 'un chiffre', met: true },
      { label: 'un caractère spécial', met: false },
    ]);
  });

  test('the maximum shows only once it is broken', () => {
    expect(passwordRules(`a1!${'x'.repeat(62)}`).map((rule) => rule.label)).toContain(
      '64 caractères maximum',
    );
    expect(passwordRules('Zizou-1998').map((rule) => rule.label)).not.toContain(
      '64 caractères maximum',
    );
  });
});

describe('signUpErrors (#369)', () => {
  test('nothing for a form that can be sent', () => {
    expect(signUpErrors(valid)).toEqual({
      email: null,
      name: null,
      password: null,
      confirmation: null,
    });
  });

  test('every field at fault at once, not only the first', () => {
    expect(
      signUpErrors({ ...valid, email: 'zizou', nickname: '', password: 'zizou', confirmation: '' }),
    ).toEqual({
      email: 'Indique une adresse email valide.',
      name: 'Indique un pseudo ou ton nom.',
      password:
        'Ton mot de passe doit avoir 8 caractères minimum, un chiffre, un caractère spécial.',
      confirmation: 'Confirme ton mot de passe.',
    });
  });
});
