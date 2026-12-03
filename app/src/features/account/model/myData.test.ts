import { deletionProblem, exportFileName } from './myData';

describe('deletionProblem', () => {
  it('asks for the password', () => {
    expect(deletionProblem('')).toBe('Tape ton mot de passe pour confirmer.');
  });

  it('lets any typed password through: the API checks it', () => {
    expect(deletionProblem('x')).toBeNull();
  });
});

describe('exportFileName', () => {
  it('dates the file', () => {
    expect(exportFileName(new Date('2026-12-03T10:00:00Z'))).toBe(
      'packsport-donnees-2026-12-03.json',
    );
  });
});
