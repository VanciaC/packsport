import { useIsFocused, useLocalSearchParams, usePathname } from 'expo-router';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Animated, Dimensions, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NATIVE_DRIVER, PAGE_EASING, PAGE_MS, PAGE_SPRING, useReducedMotion } from './motion';
import { PageMotionContext, RISE, RISING } from './pageMotion';
import { takeZoom, zoomEntrance } from './zoomOrigin';
import { AnchorContext, type AnchorRegistry } from './ScrollAnchor';
import { anchorScrollY } from './scrollFocus';
import { ScreenScrollContext, type ScreenScroll } from './screenScroll';
import { useSteadyPage } from './useSteadyPage';
import { useWideLayout } from './useWideLayout';

/** The whole height of the window, for a page that never scrolls. */
const FILLED = { flex: 1, minHeight: 0 } as const;

/** How close to the bottom of the page, in px, a long list starts showing its next part. */
const NEAR_END = 240;

/**
 * The frame of every screen: safe areas (notch, home bar), the page background, and the
 * content column. `insideTabs`: the tab bar under the screen already keeps clear of the home
 * bar, so the screen leaves out the bottom safe area. On a wide window (desktop layout, #123),
 * a screen of the signed-in area uses the width next to the sidebar; the others (login...)
 * keep their narrow, centered column, unless `wideColumn` asks for the wide one (a player's
 * profile, open without the sidebar, US-61). The content comes in each time the page gets the
 * focus (#146, #285), not only when it opens: the tabs stay mounted, so a tab shown again would
 * otherwise jump into view. How it comes in (slide, rise or fade) is `PageMotionContext`'s call;
 * only the content moves, and nothing does when motion is reduced.
 *
 * A link can open the page at a section (#232): `?focus=<anchor>&at=<nonce>` scrolls a
 * `ScrollAnchor` of that id to the top and highlights it; `at` alone scrolls to the top. The tabs
 * keep their scroll, so without it a link could land at the bottom of the page.
 */
export function Screen({
  children,
  insideTabs = false,
  wideColumn = false,
  fill = false,
}: {
  children: ReactNode;
  insideTabs?: boolean;
  /** Outside the tabs, the wide column all the same on a wide window. */
  wideColumn?: boolean;
  /**
   * The page is exactly the window, edge to edge, and never scrolls: its parts do. On a phone it
   * takes the place of the tab bar too (the card editor, #319).
   */
  fill?: boolean;
}) {
  const wide = useWideLayout() && (insideTabs || wideColumn);
  const reduced = useReducedMotion();
  const [enter] = useState(() => new Animated.Value(0));
  const [offset] = useState(() => new Animated.ValueXY({ x: 0, y: RISE }));
  const [scale] = useState(() => new Animated.Value(RISING.scale));
  const focused = useIsFocused();
  const pathname = usePathname();
  const motion = useContext(PageMotionContext);
  // The path changes for every page, focused or not: a page tells the layout it arrived only once
  // each time it gets the focus.
  const arrived = useRef(false);
  useEffect(() => {
    if (!focused) {
      // Out of sight behind the other tab: ready to come in again, with no flash of the old view.
      arrived.current = false;
      enter.setValue(0);
      return;
    }
    if (reduced) {
      arrived.current = true;
      takeZoom();
      enter.setValue(1);
      offset.setValue({ x: 0, y: 0 });
      scale.setValue(1);
      return;
    }
    if (arrived.current) return;
    arrived.current = true;
    // #291: opened by tapping a card, a row, a player: the page grows from where the tap was.
    const tap = takeZoom();
    const usual = motion?.arrive(pathname) ?? RISING;
    const entrance = tap ? zoomEntrance(tap, Dimensions.get('window')) : usual;
    offset.setValue({ x: entrance.x, y: entrance.y });
    scale.setValue(entrance.scale);
    enter.setValue(0);
    // The fade on a curve, the move and the zoom on a spring that settles without a bounce.
    const spring = { ...PAGE_SPRING, useNativeDriver: NATIVE_DRIVER };
    Animated.parallel([
      Animated.timing(enter, {
        toValue: 1,
        duration: PAGE_MS,
        easing: PAGE_EASING,
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.spring(offset, { toValue: { x: 0, y: 0 }, ...spring }),
      Animated.spring(scale, { toValue: 1, ...spring }),
    ]).start();
  }, [enter, offset, scale, focused, reduced, pathname, motion]);

  const { focus, at } = useLocalSearchParams<{ focus?: string; at?: string }>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const viewport = useRef(0);
  const content = useRef(0);
  // #56: the parts of the page that load more near its end (useNearEnd).
  const nearEndListeners = useRef(new Set<() => void>());
  const nearEnd = (contentHeight: number) => {
    content.current = contentHeight;
    // Not before the window is measured: every page would look close to its end.
    if (
      nearEndListeners.current.size > 0 &&
      viewport.current > 0 &&
      contentHeight - (scrollY.current + viewport.current) < NEAR_END
    ) {
      nearEndListeners.current.forEach((listener) => listener());
    }
  };
  const nearEndRef = useRef(nearEnd);
  useEffect(() => {
    nearEndRef.current = nearEnd;
  });
  // After each render too: a list that grew, or a page whose list arrived without changing its
  // height (shorter than the window), may still leave the end in sight.
  useEffect(() => {
    nearEnd(content.current);
  });
  const anchors = useRef(new Map<string, ComponentRef<typeof View>>());
  // The section a link asked for and not reached yet: it may still be loading.
  const pending = useRef<string | null>(null);
  const [highlighted, setHighlighted] = useState<AnchorRegistry['highlighted']>(null);

  const reach = useCallback((id: string) => {
    const anchor = anchors.current.get(id);
    const view = scroll.current as unknown as ComponentRef<typeof View> | null;
    if (!anchor || !view) return;
    pending.current = null;
    view.measureInWindow((_x, viewportTop) =>
      anchor.measureInWindow((_ax, anchorTop) => {
        scroll.current?.scrollTo({
          y: anchorScrollY(scrollY.current, anchorTop, viewportTop),
          animated: true,
        });
        setHighlighted((current) => ({ id, nonce: (current?.nonce ?? 0) + 1 }));
      }),
    );
  }, []);

  // A push opens the page anew with `focus` and no `at` (#393): the place is reached all the same.
  useEffect(() => {
    if (!at && !focus) return;
    if (focus) {
      pending.current = focus;
      reach(focus);
    } else {
      scroll.current?.scrollTo({ y: 0, animated: true });
    }
  }, [at, focus, reach]);

  const { floor, column, floorStyle, onColumnLayout, keepSteady } = useSteadyPage({
    scroll,
    y: scrollY,
    viewport,
    content,
  });

  // #56: what a section of the page needs to keep the scroll steady as it changes (SectionStage).
  const screenScroll = useMemo<ScreenScroll>(
    () => ({
      y: () => scrollY.current,
      viewport: () => viewport.current,
      content: () => content.current,
      scrollTo: (y) => scroll.current?.scrollTo({ y: Math.max(0, y), animated: true }),
      listenNearEnd: (listener) => {
        nearEndListeners.current.add(listener);
        return () => nearEndListeners.current.delete(listener);
      },
      checkNearEnd: () => nearEndRef.current(content.current),
      keepSteady,
      topOf: (view, then) => {
        const frame = scroll.current as unknown as ComponentRef<typeof View> | null;
        if (!frame || !view) return;
        frame.measureInWindow((_x, viewportTop) =>
          view.measureInWindow((_vx, viewTop) =>
            then(anchorScrollY(scrollY.current, viewTop, viewportTop)),
          ),
        );
      },
    }),
    [keepSteady],
  );
  const registry = useMemo<AnchorRegistry>(
    () => ({
      register: (id, view) => {
        if (view) anchors.current.set(id, view);
        else anchors.current.delete(id);
      },
      laidOut: (id) => {
        if (pending.current === id) reach(id);
      },
      highlighted,
    }),
    [highlighted, reach],
  );
  return (
    <SafeAreaView
      edges={
        insideTabs && !(fill && !wide)
          ? ['top', 'left', 'right']
          : ['top', 'left', 'right', 'bottom']
      }
      className="flex-1 bg-canvas"
    >
      <ScrollView
        ref={scroll}
        onScroll={(event) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
          viewport.current = event.nativeEvent.layoutMeasurement.height;
          nearEnd(event.nativeEvent.contentSize.height);
        }}
        onLayout={(event) => {
          viewport.current = event.nativeEvent.layout.height;
          nearEnd(content.current);
        }}
        onContentSizeChange={(_width, height) => nearEnd(height)}
        scrollEventThrottle={32}
        scrollEnabled={!fill}
        contentContainerClassName={`${fill ? 'h-full' : 'grow'} ${
          fill && !wide ? '' : wide ? 'px-8 py-8' : insideTabs ? 'px-4 pb-6 pt-4' : 'px-4 py-8'
        }`}
        keyboardShouldPersistTaps="handled"
        // On the web, room for the scrollbar is kept even when the page fits: when something grows
        // past the end for a moment (a card turning over in 3D), the page does not narrow, reflow
        // and shake. A page that never scrolls goes to the edge.
        className={fill ? 'overflow-hidden' : '[scrollbar-gutter:stable]'}
      >
        {/* Styled inline: className is not applied to Animated views. */}
        <AnchorContext.Provider value={registry}>
          <ScreenScrollContext.Provider value={screenScroll}>
            <View ref={floor} style={fill ? FILLED : floorStyle}>
              <Animated.View
                ref={column}
                onLayout={onColumnLayout}
                style={{
                  width: '100%',
                  alignSelf: 'center',
                  maxWidth: wide ? 1152 : fill ? undefined : 448,
                  gap: fill ? 0 : wide ? 24 : 20,
                  ...(fill ? FILLED : null),
                  opacity: enter,
                  transform: [{ translateX: offset.x }, { translateY: offset.y }, { scale }],
                }}
              >
                {children}
              </Animated.View>
            </View>
          </ScreenScrollContext.Provider>
        </AnchorContext.Provider>
      </ScrollView>
    </SafeAreaView>
  );
}
