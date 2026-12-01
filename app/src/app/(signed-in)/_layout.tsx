import { Redirect } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { ActivityIndicator, Text, View } from 'react-native';

import { useAuth } from '@/features/account';
import { useLeftToRate } from '@/features/rating';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { SideNav, SideNavItem, Tab, TabAction, TabBar, useWideLayout } from '@/shared/ui';

/**
 * Screens for logged-in players: the "(signed-in)" folder groups them without adding to the URL.
 * Like a Laravel route group behind the `auth` middleware.
 *
 * Expo Router's headless tabs give the routing (each TabTrigger is a route of this folder) and
 * leave the look to us: the bottom tab bar of the phone mock-ups, or on a wide window the
 * sidebar of the desktop mock-up (#123). Both list the same routes. Sections whose screens
 * don't exist yet show but stay inactive (#37, #56, #28). "Noter" shows how many teammates
 * are left to rate (#128).
 */
export default function SignedInLayout() {
  const { status } = useAuth();
  const { colors } = useTheme();
  const wide = useWideLayout();
  const leftToRate = useLeftToRate(status === 'signedIn');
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

  if (wide) {
    return (
      <Tabs style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.canvas }}>
        <TabList asChild>
          <SideNav footer={<SportBlock />}>
            <TabTrigger name="index" href="/" asChild>
              <SideNavItem label="Accueil" icon="home" />
            </TabTrigger>
            <TabTrigger name="card" href="/card" asChild>
              <SideNavItem label="Ma carte" icon="card" />
            </TabTrigger>
            <TabTrigger name="rate" href="/rate" asChild>
              <SideNavItem label="Noter" icon="star" badge={leftToRate} />
            </TabTrigger>
            <SideNavItem label="Mes matchs" icon="calendar" soon />
            <SideNavItem label="Mes équipes" icon="team" soon />
            <SideNavItem label="Badges" icon="trophy" soon />
            <TabTrigger name="profile" href="/profile" style={HIDDEN} />
            <TabTrigger name="self-assessment" href="/self-assessment" style={HIDDEN} />
          </SideNav>
        </TabList>
        <TabSlot />
      </Tabs>
    );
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
          <TabTrigger name="rate" href="/rate" asChild>
            <TabAction label="Noter un match" icon="star" badge={leftToRate} />
          </TabTrigger>
          <TabTrigger name="card" href="/card" asChild>
            <Tab label="Ma carte" icon="card" />
          </TabTrigger>
          <Tab label="Badges" icon="trophy" soon />
          <TabTrigger name="profile" href="/profile" style={HIDDEN} />
          <TabTrigger name="self-assessment" href="/self-assessment" style={HIDDEN} />
        </TabBar>
      </TabList>
    </Tabs>
  );
}

/**
 * "Mon profil" (#20) is a tab route without its own entry: the header avatar opens it. Its
 * trigger only declares the route to the tabs.
 */
const HIDDEN = { display: 'none' } as const;

/** The bottom of the sidebar: the sport of the MVP, the others announced. */
function SportBlock() {
  const sport = useSport(DEFAULT_SPORT);
  return (
    <View className="rounded-2xl border border-line bg-canvas p-3">
      <Text className="font-body-bold text-[11px] uppercase tracking-widest text-ink-muted">
        Sport
      </Text>
      <Text className="mt-0.5 font-body-bold text-[15px] text-ink">{sport.data?.name ?? '…'}</Text>
      <Text className="font-body text-xs text-ink-muted">D’autres sports bientôt</Text>
    </View>
  );
}
