import { useLocalSearchParams } from 'expo-router';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Animated, ScrollView, type View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ENTER_MS, NATIVE_DRIVER, useReducedMotion } from './motion';
import { AnchorContext, type AnchorRegistry } from './ScrollAnchor';
import { anchorScrollY } from './scrollFocus';
import { useWideLayout } from './useWideLayout';

/**
 * The frame of every screen: safe areas (notch, home bar), the page background, and the
 * content column. `insideTabs`: the tab bar under the screen already keeps clear of the home
 * bar, so the screen leaves out the bottom safe area. On a wide window (desktop layout, #123),
 * a screen of the signed-in area uses the width next to the sidebar; the others (login...)
 * keep their narrow, centered column, unless `wideColumn` asks for the wide one (a player's
 * profile, open without the sidebar, US-61). The content rises into place when the screen opens
 * (#146): short, like a player stepping onto the pitch, skipped when motion is reduced.
 *
 * A link can open the page at a section (#232): `?focus=<anchor>&at=<nonce>` scrolls a
 * `ScrollAnchor` of that id to the top and highlights it; `at` alone scrolls to the top. The tabs
 * keep their scroll, so without it a link could land at the bottom of the page.
 */
export function Screen({
  children,
  insideTabs = false,
  wideColumn = false,
}: {
  children: ReactNode;
  insideTabs?: boolean;
  /** Outside the tabs, the wide column all the same on a wide window. */
  wideColumn?: boolean;
}) {
  const wide = useWideLayout() && (insideTabs || wideColumn);
  const reduced = useReducedMotion();
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      enter.setValue(1);
      return;
    }
    Animated.timing(enter, {
      toValue: 1,
      duration: ENTER_MS + 60,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [enter, reduced]);
  const rise = enter.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  const { focus, at } = useLocalSearchParams<{ focus?: string; at?: string }>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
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
        }}
        scrollEventThrottle={32}
        contentContainerClassName={`grow ${
          wide ? 'px-8 py-8' : insideTabs ? 'px-4 pb-6 pt-4' : 'px-4 py-8'
        }`}
        keyboardShouldPersistTaps="handled"
      >
        {/* Styled inline: className is not applied to Animated views. */}
        <Animated.View
          style={{
            width: '100%',
            alignSelf: 'center',
            maxWidth: wide ? 1152 : 448,
            gap: wide ? 24 : 20,
            opacity: enter,
            transform: [{ translateY: rise }],
          }}
        >
          <AnchorContext.Provider value={registry}>{children}</AnchorContext.Provider>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
