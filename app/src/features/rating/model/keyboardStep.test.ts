import { keyboardStep } from './keyboardStep';

describe('keyboardStep', () => {
  const page = { tagName: 'DIV' };

  it('goes back with the left arrow and on with the right one', () => {
    expect(keyboardStep('ArrowLeft', page, false)).toBe(-1);
    expect(keyboardStep('ArrowRight', page, false)).toBe(1);
    expect(keyboardStep('ArrowRight', null, false)).toBe(1);
  });

  it('ignores the other keys', () => {
    expect(keyboardStep('ArrowUp', page, false)).toBe(0);
    expect(keyboardStep('Enter', page, false)).toBe(0);
  });

  it('leaves the arrows to a field being typed in', () => {
    expect(keyboardStep('ArrowLeft', { tagName: 'input' }, false)).toBe(0);
    expect(keyboardStep('ArrowLeft', { tagName: 'TEXTAREA' }, false)).toBe(0);
    expect(keyboardStep('ArrowLeft', { tagName: 'DIV', isContentEditable: true }, false)).toBe(0);
  });

  it('leaves the arrows to a slider or a list', () => {
    expect(keyboardStep('ArrowRight', { tagName: 'DIV', role: 'slider' }, false)).toBe(0);
    expect(keyboardStep('ArrowRight', { tagName: 'DIV', role: 'radiogroup' }, false)).toBe(0);
  });

  it('leaves a key with a modifier to the browser', () => {
    expect(keyboardStep('ArrowLeft', page, true)).toBe(0);
  });
});
