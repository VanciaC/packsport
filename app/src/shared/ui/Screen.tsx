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
import { useWideLayout } from './useWideLayout';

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
  onNearEnd,
  top,
}: {
  children: ReactNode;
  /**
   * The top of the page, its title and tabs (#56): it comes in with the rest, but stays put when
   * the page is another section of the same one (a tab of "Mon Pack"), so only the content moves.
   */
  top?: ReactNode;
  insideTabs?: boolean;
  /** Outside the tabs, the wide column all the same on a wide window. */
  wideColumn?: boolean;
  /**
   * The bottom of the page is in sight or close (#56): a long list shows its next part, so the
   * page loads only what is seen. Also called while the page is shorter than the window.
   */
  onNearEnd?: () => void;
}) {
  const wide = useWideLayout() && (insideTabs || wideColumn);
  const reduced = useReducedMotion();
  const [enter] = useState(() => new Animated.Value(0));
  const [offset] = useState(() => new Animated.ValueXY({ x: 0, y: RISE }));
  const [scale] = useState(() => new Animated.Value(RISING.scale));
  // The top's own values: the same entrance, or none from a section of the same page.
  const [topEnter] = useState(() => new Animated.Value(0));
  const [topOffset] = useState(() => new Animated.ValueXY({ x: 0, y: RISE }));
  const [topScale] = useState(() => new Animated.Value(RISING.scale));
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
      topEnter.setValue(0);
      return;
    }
    if (reduced) {
      arrived.current = true;
      takeZoom();
      for (const [fade, move, size] of [
        [enter, offset, scale],
        [topEnter, topOffset, topScale],
      ] as const) {
        fade.setValue(1);
        move.setValue({ x: 0, y: 0 });
        size.setValue(1);
      }
      return;
    }
    if (arrived.current) return;
    arrived.current = true;
    // #291: opened by tapping a card, a row, a player: the page grows from where the tap was.
    const tap = takeZoom();
    const usual = motion?.arrive(pathname) ?? RISING;
    const entrance = tap ? zoomEntrance(tap, Dimensions.get('window')) : usual;
    const still = !tap && entrance.section === true;
    const layers = still
      ? [[enter, offset, scale] as const]
      : ([
          [enter, offset, scale],
          [topEnter, topOffset, topScale],
        ] as const);
    if (still) {
      topEnter.setValue(1);
      topOffset.setValue({ x: 0, y: 0 });
      topScale.setValue(1);
    }
    // The fade on a curve, the move and the zoom on a spring that settles without a bounce.
    const spring = { ...PAGE_SPRING, useNativeDriver: NATIVE_DRIVER };
    Animated.parallel(
      layers.flatMap(([fade, move, size]) => {
        move.setValue({ x: entrance.x, y: entrance.y });
        size.setValue(entrance.scale);
        fade.setValue(0);
        return [
          Animated.timing(fade, {
            toValue: 1,
            duration: PAGE_MS,
            easing: PAGE_EASING,
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.spring(move, { toValue: { x: 0, y: 0 }, ...spring }),
          Animated.spring(size, { toValue: 1, ...spring }),
        ];
      }),
    ).start();
  }, [enter, offset, scale, topEnter, topOffset, topScale, focused, reduced, pathname, motion]);

  const { focus, at } = useLocalSearchParams<{ focus?: string; at?: string }>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const viewport = useRef(0);
  const content = useRef(0);
  const nearEnd = (contentHeight: number) => {
    content.current = contentHeight;
    // Not before the window is measured: every page would look close to its end.
    if (
      onNearEnd &&
      viewport.current > 0 &&
      contentHeight - (scrollY.current + viewport.current) < NEAR_END
    ) {
      onNearEnd();
    }
  };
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

  useEffect(() => {
    if (!at) return;
    if (focus) {
      pending.current = focus;
      reach(focus);
    } else {
      scroll.current?.scrollTo({ y: 0, animated: true });
    }
  }, [at, focus, reach]);

  // #56: what a section of the page needs to keep the scroll steady as it changes (SectionStage).
  const screenScroll = useMemo<ScreenScroll>(
    () => ({
      y: () => scrollY.current,
      viewport: () => viewport.current,
      content: () => content.current,
      scrollTo: (y) => scroll.current?.scrollTo({ y: Math.max(0, y), animated: true }),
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
    [],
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
      edges={insideTabs ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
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
        contentContainerClassName={`grow ${
          wide ? 'px-8 py-8' : insideTabs ? 'px-4 pb-6 pt-4' : 'px-4 py-8'
        }`}
        keyboardShouldPersistTaps="handled"
      >
        {/* Styled inline: className is not applied to Animated views. */}
        <AnchorContext.Provider value={registry}>
          <ScreenScrollContext.Provider value={screenScroll}>
            <View
              style={{
                width: '100%',
                alignSelf: 'center',
                maxWidth: wide ? 1152 : 448,
                gap: wide ? 24 : 20,
              }}
            >
              {top ? (
                <Animated.View
                  style={{
                    gap: wide ? 24 : 20,
                    opacity: topEnter,
                    transform: [
                      { translateX: topOffset.x },
                      { translateY: topOffset.y },
                      { scale: topScale },
                    ],
                  }}
                >
                  {top}
                </Animated.View>
              ) : null}
              <Animated.View
                style={{
                  gap: wide ? 24 : 20,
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
