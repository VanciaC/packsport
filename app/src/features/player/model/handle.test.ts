import { fullHandle } from './handle';

describe('fullHandle', () => {
  it('reads a full handle, the tag in capitals', () => {
    expect(fullHandle('Hugo#K7Q')).toBe('Hugo#K7Q');
    expect(fullHandle('  hugo # k7q ')).toBe('hugo#K7Q');
    expect(fullHandle('Karim Benali#X2P')).toBe('Karim Benali#X2P');
  });

  it('is null while the handle is not complete', () => {
    expect(fullHandle('')).toBeNull();
    expect(fullHandle('Hugo')).toBeNull();
    expect(fullHandle('Hugo#')).toBeNull();
    expect(fullHandle('Hugo#K7')).toBeNull();
    expect(fullHandle('#K7Q')).toBeNull();
    expect(fullHandle('Hugo#K7QA')).toBeNull();
    expect(fullHandle('Hugo#K7%')).toBeNull();
  });
});
