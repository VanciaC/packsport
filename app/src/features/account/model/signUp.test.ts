import { confirmationProblem, passwordMissing, signUpProblem } from './signUp';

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
