import { Redirect } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/features/account';
import { useTheme } from '@/shared/theme';
import { Tab, TabAction, TabBar } from '@/shared/ui';

/**
 * Screens for logged-in players: the "(signed-in)" folder groups them without adding to the URL.
 * Like a Laravel route group behind the `auth` middleware.
 *
 * They share the bottom tab bar of the mock-ups. Expo Router's headless tabs give the routing
 * (each TabTrigger is a route of this folder) and leave the look to our TabBar. Matches,
 * rating and badges show in the bar but stay inactive until their screens exist (#37, #40, #56).
 */
export default function SignedInLayout() {
  const { status } = useAuth();
  const { colors } = useTheme();
  if (status === 'loading') {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
      </View>
    );
  }
  if (status === 'signedOut') {
    return <Redirect href="/login" />;
  }
  return (
    <Tabs style={{ flex: 1, backgroundColor: colors.canvas }}>
      <TabSlot />
      <TabList asChild>
        <TabBar>
          <TabTrigger name="index" href="/" asChild>
            <Tab label="Accueil" icon="home" />
          </TabTrigger>
          <Tab label="Matchs" icon="calendar" soon />
          <TabAction label="Noter un match" icon="star" soon />
          <TabTrigger name="card" href="/card" asChild>
            <Tab label="Ma carte" icon="card" />
          </TabTrigger>
          <Tab label="Badges" icon="trophy" soon />
        </TabBar>
      </TabList>
    </Tabs>
  );
}
