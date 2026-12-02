import { passwordMissing, signUpProblem } from './signUp';

const valid = {
  email: 'zizou@example.test',
  password: 'Zizou-1998',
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
});
