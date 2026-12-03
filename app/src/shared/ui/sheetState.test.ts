import { sheetState } from './sheetState';

describe('sheetState', () => {
  it('lets a first rating be validated as it is', () => {
    expect(sheetState(false, false, false)).toEqual({ locked: false, canValidate: true });
  });

  it('locks a validated rating until "Modifier"', () => {
    expect(sheetState(true, false, false)).toEqual({ locked: true, canValidate: false });
    expect(sheetState(true, false, true)).toEqual({ locked: true, canValidate: false });
  });

  it('waits for a change once unlocked', () => {
    expect(sheetState(true, true, false)).toEqual({ locked: false, canValidate: false });
    expect(sheetState(true, true, true)).toEqual({ locked: false, canValidate: true });
  });
});
