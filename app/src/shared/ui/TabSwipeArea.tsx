import { router, usePathname } from 'expo-router';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated } from 'react-native';

import { NATIVE_DRIVER, PAGE_SPRING, useReducedMotion } from './motion';
import { swipeTab, type TabParents } from './pageMotion';
import { TabSwipeContext, type TabSwipe } from './tabSwipe';
import { useSwipe } from './useSwipe';
import { useWheelSwipe } from './wheelSwipe';

/** How much of the fingers' move the page follows while swiping: a hint, not a drag. */
const FOLLOW = 0.35;
/** The furthest the page follows them, in px. */
const FOLLOW_MAX = 64;

/**
 * The pages of the tabs on a phone (#289): two fingers swiping sideways turn to the tab beside,
 * left to the next one like a page, right to the previous one; the page follows the fingers a
 * little, and springs back when the swipe stops short. A page under a tab ("/match") turns from
 * its tab. One finger is left to the pages (scroll, sliders, cards that flip). A screen whose own
 * two-finger swipe means something else holds this one while it shows (`useHoldTabSwipe`).
 * #56: on the web, two fingers on a trackpad too, which the browser sends as a sideways scroll;
 * the layout gives the pages to swipe through, on a desktop only the tabs of "Mon Pack".
 */
export function TabSwipeArea({
  tabs,
  parents,
  children,
}: {
  /** The tab pages in their order on the tab bar. */
  tabs: readonly string[];
  parents: TabParents;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const [drag] = useState(() => new Animated.Value(0));
  const holds = useRef(0);
  const context = useMemo<TabSwipe>(
    () => ({
      hold: () => {
        holds.current += 1;
        return () => {
          holds.current -= 1;
        };
      },
    }),
    [],
  );

  const turn = (step: -1 | 1) => {
    const target = swipeTab(pathname, step, tabs, parents);
    if (target) router.navigate(target as never);
  };
  useWheelSwipe((step) => {
    if (holds.current === 0) turn(step);
  });
  const swipe = useSwipe({
    oneFinger: false,
    twoFingers: true,
    onNext: () => turn(1),
    onPrevious: () => turn(-1),
    onDrag: (dx) => {
      if (reduced) return;
      drag.setValue(Math.max(-FOLLOW_MAX, Math.min(FOLLOW_MAX, dx * FOLLOW)));
    },
    onDragEnd: (step) => {
      const leads = step !== 0 && swipeTab(pathname, step, tabs, parents) !== null;
      // Turning: the new page makes its own entrance from that side. Stopped short or at the
      // end of the tabs: the page springs back.
      if (leads || reduced) drag.setValue(0);
      else
        Animated.spring(drag, {
          toValue: 0,
          ...PAGE_SPRING,
          useNativeDriver: NATIVE_DRIVER,
        }).start();
    },
  });
  const capture = swipe.onMoveShouldSetResponderCapture;

  return (
    <TabSwipeContext.Provider value={context}>
      <Animated.View
        {...swipe}
        // Held by the screen shown: its own two-finger swipe wins.
        onMoveShouldSetResponderCapture={(event) =>
          holds.current === 0 && (capture?.(event) ?? false)
        }
        style={{ flex: 1, minHeight: 0, transform: [{ translateX: drag }] }}
      >
        {children}
      </Animated.View>
    </TabSwipeContext.Provider>
  );
}
