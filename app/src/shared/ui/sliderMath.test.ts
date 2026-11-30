import { fillRatio, stepped, valueAt } from './sliderMath';

const SCALE = { min: 1, max: 10, step: 0.5 };

describe('valueAt', () => {
  it('maps the ends of the track to min and max', () => {
    expect(valueAt(0, 180, SCALE)).toBe(1);
    expect(valueAt(180, 180, SCALE)).toBe(10);
  });

  it('lands on the nearest step', () => {
    // 1 + 0.5 * 9 = 5.5 exactly in the middle.
    expect(valueAt(90, 180, SCALE)).toBe(5.5);
    // 1 + (95 / 180) * 9 = 5.75 -> 6 (rounds half up).
    expect(valueAt(95, 180, SCALE)).toBe(6);
  });

  it('sticks to the ends when the finger leaves the track', () => {
    expect(valueAt(-40, 180, SCALE)).toBe(1);
    expect(valueAt(400, 180, SCALE)).toBe(10);
  });

  it('gives min before the track is measured', () => {
    expect(valueAt(50, 0, SCALE)).toBe(1);
  });
});

describe('fillRatio', () => {
  it('is 0 at min, 1 at max', () => {
    expect(fillRatio(1, SCALE)).toBe(0);
    expect(fillRatio(10, SCALE)).toBe(1);
    expect(fillRatio(5.5, SCALE)).toBe(0.5);
  });
});

describe('stepped', () => {
  it('moves by one step and stays on the scale', () => {
    expect(stepped(6, 1, SCALE)).toBe(6.5);
    expect(stepped(6, -1, SCALE)).toBe(5.5);
    expect(stepped(10, 1, SCALE)).toBe(10);
    expect(stepped(1, -1, SCALE)).toBe(1);
  });
});
