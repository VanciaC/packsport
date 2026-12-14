import type { GestureResponderEvent } from 'react-native';

import type { Entrance } from './pageMotion';

/** How small the page starts when it zooms in from what was tapped (#291). */
export const ZOOM_SCALE = 0.82;
/** How far towards the tapped point it starts, as a share of the way from the centre. */
export const ZOOM_PULL = 0.45;
/** A tap older than this opened nothing: its point is forgotten. */
export const ZOOM_TTL_MS = 1500;

type Point = { x: number; y: number };

let pending: (Point & { at: number }) | null = null;

/** Remembers where the player tapped to open details, for the page that comes next. */
export function markZoom(point: Point, now: number = Date.now()): void {
  pending = { ...point, at: now };
}

/** The tap, from a press event: `onPress={(event) => { zoomFrom(event); router.push(...) }}`. */
export function zoomFrom(event: GestureResponderEvent | undefined): void {
  const native = event?.nativeEvent;
  if (native && Number.isFinite(native.pageX) && Number.isFinite(native.pageY)) {
    markZoom({ x: native.pageX, y: native.pageY });
  }
}

/** The tap to zoom from, once: a second page does not zoom from it again. */
export function takeZoom(now: number = Date.now()): Point | null {
  const point = pending;
  pending = null;
  if (!point || now - point.at > ZOOM_TTL_MS) return null;
  return { x: point.x, y: point.y };
}

/**
 * The entrance of a page opened from a tap at `origin` (#291): small and shifted towards that
 * point, it grows into place, as if the player went into what they tapped.
 */
export function zoomEntrance(origin: Point, screen: { width: number; height: number }): Entrance {
  return {
    x: Math.round((origin.x - screen.width / 2) * ZOOM_PULL),
    y: Math.round((origin.y - screen.height / 2) * ZOOM_PULL),
    scale: ZOOM_SCALE,
  };
}
