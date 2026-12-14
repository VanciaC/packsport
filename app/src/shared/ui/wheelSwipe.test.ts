import { WHEEL_COMMIT, WHEEL_GAP_MS, WHEEL_IDLE, wheelStep, type WheelGesture } from './wheelSwipe';

/** Plays wheel events 16 ms apart from `start`, and the steps they lead to. */
function play(events: [number, number][], start = 0, from: WheelGesture = WHEEL_IDLE) {
  let gesture = from;
  const steps: number[] = [];
  events.forEach(([dx, dy], index) => {
    const result = wheelStep(gesture, dx, dy, start + index * 16);
    gesture = result.gesture;
    if (result.step !== 0) steps.push(result.step);
  });
  return { steps, gesture };
}

describe('wheelStep', () => {
  it('turns to the next page once the fingers went far enough left', () => {
    expect(
      play([
        [40, 0],
        [40, 0],
        [40, 0],
      ]).steps,
    ).toEqual([1]);
  });

  it('turns to the previous page the other way', () => {
    expect(
      play([
        [-50, 2],
        [-50, 0],
      ]).steps,
    ).toEqual([-1]);
  });

  it('turns only once per gesture, inertia included', () => {
    expect(play(Array.from({ length: 20 }, () => [40, 0] as [number, number])).steps).toEqual([1]);
  });

  it('leaves a vertical or crooked scroll to the page', () => {
    expect(
      play([
        [40, 60],
        [40, 60],
        [40, 60],
      ]).steps,
    ).toEqual([]);
  });

  it('starts a new gesture after a pause', () => {
    const first = play([[WHEEL_COMMIT, 0]]);
    expect(first.steps).toEqual([1]);
    expect(play([[WHEEL_COMMIT, 0]], WHEEL_GAP_MS + 100, first.gesture).steps).toEqual([1]);
  });

  it('needs a real move: a nudge does nothing', () => {
    expect(
      play([
        [20, 0],
        [20, 0],
      ]).steps,
    ).toEqual([]);
  });
});
