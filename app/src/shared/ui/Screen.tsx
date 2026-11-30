import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * The frame of every screen: safe areas (notch, home bar), the page background, and a
 * readable column on wide web screens.
 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView contentContainerClassName="grow px-4 py-8" keyboardShouldPersistTaps="handled">
        <View className="w-full max-w-md gap-6 self-center">{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
