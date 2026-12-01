import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Shared settings of the app's animations (#138): short, springy, never in the way. They use
 * React Native's own `Animated`, which runs the same on the web and on a phone.
 */

/** The native driver moves views off the JavaScript thread; the web has none. */
export const NATIVE_DRIVER = Platform.OS !== 'web';

/** How long an entrance lasts, in ms: noticeable, never waited for. */
export const ENTER_MS = 220;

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
