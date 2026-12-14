import { useEffect, useState } from 'react';
import { AccessibilityInfo, Easing, Platform } from 'react-native';

/**
 * Shared settings of the app's animations (#138): short, springy, never in the way. They use
 * React Native's own `Animated`, which runs the same on the web and on a phone.
 */

/** The native driver moves views off the JavaScript thread; the web has none. */
export const NATIVE_DRIVER = Platform.OS !== 'web';

/** How long an entrance lasts, in ms: noticeable, never waited for. */
export const ENTER_MS = 220;

/** How long a page takes to fade in (#285, #289): over before the player looks for what they tapped. */
export const PAGE_MS = 240;

/**
 * How a page's content moves into place (#289): a spring, done in about 350 ms. #56: damped so it
 * settles without overshooting; the bounce read as too strong from page to page.
 */
export const PAGE_SPRING = { damping: 30, stiffness: 240, mass: 1 } as const;

/** Quick off the mark, gentle on arrival, no bounce: the page settles, it doesn't land. */
export const PAGE_EASING = Easing.bezier(0.22, 1, 0.36, 1);

/**
 * True when the player asked the system to reduce motion (iOS, Android, or the browser's
 * prefers-reduced-motion): animations then jump straight to their end.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (alive) setReduced(value);
      })
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
