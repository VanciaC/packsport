import { useRef } from 'react';
import type { GestureResponderEvent, ViewProps } from 'react-native';

/** How far the fingers go sideways before the move counts as a swipe, in px. */
const START = 24;
/** How far they must have gone when lifted for the swipe to change anything, in px. */
const COMMIT = 60;

/**
 * A move is a swipe once it went far enough sideways, and much more sideways than up or down:
 * scrolling the page, slightly crooked, stays a scroll.
 */
export function isSideways(dx: number, dy: number): boolean {
  return Math.abs(dx) > START && Math.abs(dx) > Math.abs(dy) * 2;
}

/**
 * Where a swipe leads once the fingers are lifted: 1 to the next (the fingers went left, like
 * turning a page), -1 to the previous, 0 when it stopped short.
 */
export function swipeStep(dx: number): -1 | 0 | 1 {
  if (dx < -COMMIT) return 1;
  if (dx > COMMIT) return -1;
  return 0;
}

type Point = { x: number; y: number };

/** The middle of the fingers on the screen, so two fingers count as one point. */
function centre(event: GestureResponderEvent): Point {
  const { touches, pageX, pageY } = event.nativeEvent;
  if (!touches || touches.length === 0) return { x: pageX, y: pageY };
  const sum = touches.reduce(
    (total, touch) => ({ x: total.x + touch.pageX, y: total.y + touch.pageY }),
    {
      x: 0,
      y: 0,
    },
  );
  return { x: sum.x / touches.length, y: sum.y / touches.length };
}

function fingerCount(event: GestureResponderEvent): number {
  return Math.max(1, event.nativeEvent.touches?.length ?? 1);
}

/**
 * Responder props that turn a sideways swipe on a view into "previous" or "next", with the
 * responder system so it works the same with a finger, a mouse, on the web and on a phone.
 * <p>
 * One finger (`oneFinger`) is asked last, in the bubble phase: a deeper view that swipes too
 * wins, and so does a slider, which keeps every touch aimed at it. Two fingers (`twoFingers`) are
 * asked first, in the capture phase, so they work over anything that does not hold the touch
 * already: a page can change section with two fingers even on a sheet that swipes with one.
 * <p>
 * `onDrag` follows the fingers once the move is a swipe (how far sideways, in px), for a view that
 * moves with them; `onDragEnd` then says where it leads, 0 when it stopped short or was taken
 * over by another view.
 */
export function useSwipe({
  onPrevious,
  onNext,
  onDrag,
  onDragEnd,
  oneFinger = true,
  twoFingers = false,
}: {
  onPrevious?: () => void;
  onNext?: () => void;
  onDrag?: (dx: number) => void;
  onDragEnd?: (step: -1 | 0 | 1) => void;
  oneFinger?: boolean;
  twoFingers?: boolean;
}): ViewProps {
  // Where the gesture started, reset whenever the number of fingers changes; the last point seen.
  const start = useRef<Point & { count: number }>({ x: 0, y: 0, count: 0 });
  const last = useRef<Point>({ x: 0, y: 0 });
  const note = (event: GestureResponderEvent) => {
    const count = fingerCount(event);
    const point = centre(event);
    if (count !== start.current.count) start.current = { ...point, count };
    last.current = point;
  };
  const sideways = () =>
    isSideways(last.current.x - start.current.x, last.current.y - start.current.y);

  return {
    // Noted on every touch, the children still get it.
    onStartShouldSetResponderCapture: (event) => {
      start.current = { ...centre(event), count: fingerCount(event) };
      last.current = centre(event);
      return false;
    },
    onMoveShouldSetResponderCapture: (event) => {
      note(event);
      return twoFingers && start.current.count >= 2 && sideways();
    },
    onMoveShouldSetResponder: (event) => {
      note(event);
      return oneFinger && start.current.count === 1 && sideways();
    },
    onResponderMove: (event) => {
      last.current = centre(event);
      onDrag?.(last.current.x - start.current.x);
    },
    onResponderTerminate: () => {
      start.current = { x: 0, y: 0, count: 0 };
      onDragEnd?.(0);
    },
    onResponderRelease: () => {
      const step = swipeStep(last.current.x - start.current.x);
      start.current = { x: 0, y: 0, count: 0 };
      onDragEnd?.(step);
      if (step === 1) onNext?.();
      else if (step === -1) onPrevious?.();
    },
  };
}
