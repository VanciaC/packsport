import { useEffect, useState, type ReactNode } from 'react';
import { Animated, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ENTER_MS, NATIVE_DRIVER, useReducedMotion } from './motion';
import { useWideLayout } from './useWideLayout';

/**
 * The frame of every screen: safe areas (notch, home bar), the page background, and the
 * content column. `insideTabs`: the tab bar under the screen already keeps clear of the home
 * bar, so the screen leaves out the bottom safe area. On a wide window (desktop layout, #123),
 * a screen of the signed-in area uses the width next to the sidebar; the others (login...)
 * keep their narrow, centered column, unless `wideColumn` asks for the wide one (a player's
 * profile, open without the sidebar, US-61). The content rises into place when the screen opens
 * (#146): short, like a player stepping onto the pitch, skipped when motion is reduced.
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
  return (
    <SafeAreaView
      edges={insideTabs ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      className="flex-1 bg-canvas"
    >
      <ScrollView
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
          {children}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}
