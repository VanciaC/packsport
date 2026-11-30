import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * The frame of every screen: safe areas (notch, home bar), the page background, and a
 * readable column on wide web screens. `insideTabs`: the tab bar under the screen already
 * keeps clear of the home bar, so the screen leaves out the bottom safe area.
 */
export function Screen({
  children,
  insideTabs = false,
}: {
  children: ReactNode;
  insideTabs?: boolean;
}) {
  return (
    <SafeAreaView
      edges={insideTabs ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      className="flex-1 bg-canvas"
    >
      <ScrollView
        contentContainerClassName={`grow px-4 ${insideTabs ? 'pb-6 pt-4' : 'py-8'}`}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-md gap-5 self-center">{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
