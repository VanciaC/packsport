import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useWideLayout } from './useWideLayout';

/**
 * The frame of every screen: safe areas (notch, home bar), the page background, and the
 * content column. `insideTabs`: the tab bar under the screen already keeps clear of the home
 * bar, so the screen leaves out the bottom safe area. On a wide window (desktop layout, #123),
 * a screen of the signed-in area uses the width next to the sidebar; the others (login...)
 * keep their narrow, centered column.
 */
export function Screen({
  children,
  insideTabs = false,
}: {
  children: ReactNode;
  insideTabs?: boolean;
}) {
  const wide = useWideLayout() && insideTabs;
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
        <View className={`w-full self-center ${wide ? 'max-w-6xl gap-6' : 'max-w-md gap-5'}`}>
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
