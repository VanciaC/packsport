import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/** How far the two fingers scroll sideways on a trackpad before it turns the page, in px. */
export const WHEEL_COMMIT = 90;
/** A pause longer than this, in ms, starts a new gesture. */
export const WHEEL_GAP_MS = 180;

/** The sideways scroll gathered so far in one gesture, and whether it already turned the page. */
export type WheelGesture = { dx: number; at: number; done: boolean };

export const WHEEL_IDLE: WheelGesture = { dx: 0, at: -Infinity, done: false };

/**
 * One wheel event of a trackpad (#56): sideways scrolls of one gesture add up, a crooked or
 * vertical one is a scroll of the page and doesn't count. Once they pass `WHEEL_COMMIT`, `step`
 * says where it leads: 1 to the next (the fingers went left, like turning a page), -1 to the
 * previous; the rest of the gesture, its inertia included, then changes nothing.
 */
export function wheelStep(
  gesture: WheelGesture,
  deltaX: number,
  deltaY: number,
  now: number,
): { gesture: WheelGesture; step: -1 | 0 | 1 } {
  const fresh = now - gesture.at > WHEEL_GAP_MS ? WHEEL_IDLE : gesture;
  if (Math.abs(deltaX) <= Math.abs(deltaY) * 1.5) {
    return { gesture: { ...fresh, at: now }, step: 0 };
  }
  const dx = fresh.dx + deltaX;
  if (fresh.done || Math.abs(dx) < WHEEL_COMMIT) {
    return { gesture: { dx, at: now, done: fresh.done }, step: 0 };
  }
  return { gesture: { dx: 0, at: now, done: true }, step: dx > 0 ? 1 : -1 };
}

/** Whether something under the pointer scrolls sideways itself (a row of chips): it keeps the gesture. */
function scrollsSideways(target: EventTarget | null): boolean {
  for (
    let node = target as HTMLElement | null;
    node && node !== document.body;
    node = node.parentElement
  ) {
    if (node.scrollWidth > node.clientWidth + 1) {
      const overflow = getComputedStyle(node).overflowX;
      if (overflow === 'auto' || overflow === 'scroll') return true;
    }
  }
  return false;
}

/**
 * On the web, two fingers swiping sideways on a trackpad (#56): the browser sends them as a
 * sideways scroll, not as touches, so the responder system never sees them. `onStep` gets 1 or -1
 * once per gesture. Off on a phone, where the touches do it.
 */
export function useWheelSwipe(onStep: (step: -1 | 1) => void, enabled = true): void {
  const latest = useRef(onStep);
  useEffect(() => {
    latest.current = onStep;
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled || typeof window === 'undefined') return undefined;
    let gesture = WHEEL_IDLE;
    const listener = (event: WheelEvent) => {
      if (event.ctrlKey || scrollsSideways(event.target)) return;
      const result = wheelStep(gesture, event.deltaX, event.deltaY, event.timeStamp);
      gesture = result.gesture;
      if (result.step !== 0) latest.current(result.step);
    };
    window.addEventListener('wheel', listener, { passive: true });
    return () => window.removeEventListener('wheel', listener);
  }, [enabled]);
}
