import { Redirect, usePathname } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { ActivityIndicator, View } from 'react-native';

import { SideNavProfile, useAuth } from '@/features/account';
import { useFriends } from '@/features/friend';
import { useMatchInvitations } from '@/features/match';
import { useCardNewsLabel, useLeftToRate } from '@/features/rating';
import { useSport } from '@/features/sport';
import { useChallenges, useTeamInvitations } from '@/features/team';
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
 * don't exist yet show but stay inactive (#37, #56, #28). "Mes matchs" counts the challenges and
 * match invitations to answer. "Noter" shows how many teammates
 * are left to rate (#128), "Mon Pack" a "NEW" sticker when ratings or a new card arrived since the last look (#188).
 * On a phone (#233), "Social" gathers "Mes équipes" and "Mes amis" in one tab; "/teams" and
 * "/friends" open it there, and "/social" opens them on a wide window.
 * The tabs keep the pages visited (`options={{ backBehavior: 'history' }}`, #224): going back returns to the page
 * the player came from, not to the first tab.
 */
export default function SignedInLayout() {
  const { status } = useAuth();
  const { colors } = useTheme();
  const wide = useWideLayout();
  const leftToRate = useLeftToRate(status === 'signedIn');
  const cardNews = useCardNewsLabel(DEFAULT_SPORT, status === 'signedIn');
  // #86: friend requests and team invitations waiting for an answer.
  const friendRequests = useFriends(status === 'signedIn').data?.incoming?.length ?? 0;
  const teamInvitations = useTeamInvitations(status === 'signedIn').data?.length ?? 0;
  // What waits on the matches page, as "Du nouveau !" says: challenges to answer and match
  // invitations.
  const matchNews =
    (useChallenges(status === 'signedIn').data?.received?.length ?? 0) +
    (useMatchInvitations(status === 'signedIn').data?.length ?? 0);
  const sport = useSport(DEFAULT_SPORT);
  const pathname = usePathname();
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
      <Tabs
        options={{ backBehavior: 'history' }}
        style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.canvas }}
      >
        <TabList asChild>
          <SideNav
            subtitle={sport.data?.name}
            footer={<SideNavProfile active={pathname === '/profile'} />}
          >
            <TabTrigger name="index" href="/" asChild>
              <SideNavItem label="Accueil" icon="home" />
            </TabTrigger>
            <TabTrigger name="card" href="/card" asChild>
              <SideNavItem label="Mon Pack" icon="card" news={cardNews} />
            </TabTrigger>
            <TabTrigger name="rate" href="/rate" asChild>
              <SideNavItem label="Noter" icon="star" badge={leftToRate} />
            </TabTrigger>
            <TabTrigger name="matches" href="/matches" asChild>
              <SideNavItem label="Mes matchs" icon="calendar" badge={matchNews} />
            </TabTrigger>
            <TabTrigger name="teams" href="/teams" asChild>
              <SideNavItem label="Mes équipes" icon="team" badge={teamInvitations} />
            </TabTrigger>
            <TabTrigger name="friends" href="/friends" asChild>
              <SideNavItem label="Mes amis" icon="user-plus" badge={friendRequests} />
            </TabTrigger>
            <SideNavItem label="Badges" icon="trophy" soon />
            <TabTrigger name="profile" href="/profile" style={HIDDEN} />
            <TabTrigger name="self-assessment" href="/self-assessment" style={HIDDEN} />
            <TabTrigger name="new-match" href="/new-match" style={HIDDEN} />
            <TabTrigger name="challenge" href="/challenge" style={HIDDEN} />
            <TabTrigger name="match" href="/match" style={HIDDEN} />
            <TabTrigger name="card-history" href="/card-history" style={HIDDEN} />
            <TabTrigger name="match-card" href="/match-card" style={HIDDEN} />
            <TabTrigger name="social" href="/social" style={HIDDEN} />
          </SideNav>
        </TabList>
        <TabSlot style={SLOT} />
      </Tabs>
    );
  }

  return (
    <Tabs options={{ backBehavior: 'history' }} style={{ flex: 1, backgroundColor: colors.canvas }}>
      <TabSlot style={SLOT} />
      <TabList asChild>
        <TabBar>
          <TabTrigger name="index" href="/" asChild>
            <Tab label="Accueil" icon="home" />
          </TabTrigger>
          <TabTrigger name="matches" href="/matches" asChild>
            <Tab label="Matchs" icon="calendar" badge={matchNews} />
          </TabTrigger>
          <TabTrigger name="rate" href="/rate" asChild>
            <TabAction label="Noter un match" icon="star" badge={leftToRate} />
          </TabTrigger>
          <TabTrigger name="card" href="/card" asChild>
            <Tab label="Mon Pack" icon="card" news={cardNews} />
          </TabTrigger>
          {/* #233: the teams and the friends share one tab on a phone; badges will go in the card. */}
          <TabTrigger name="social" href="/social" asChild>
            <Tab label="Social" icon="team" badge={teamInvitations + friendRequests} />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" style={HIDDEN} />
          <TabTrigger name="self-assessment" href="/self-assessment" style={HIDDEN} />
          <TabTrigger name="new-match" href="/new-match" style={HIDDEN} />
          <TabTrigger name="challenge" href="/challenge" style={HIDDEN} />
          <TabTrigger name="match" href="/match" style={HIDDEN} />
          <TabTrigger name="card-history" href="/card-history" style={HIDDEN} />
          <TabTrigger name="match-card" href="/match-card" style={HIDDEN} />
          <TabTrigger name="teams" href="/teams" style={HIDDEN} />
          <TabTrigger name="friends" href="/friends" style={HIDDEN} />
        </TabBar>
      </TabList>
    </Tabs>
  );
}

/**
 * "Réglages" (#20, #223) is a tab route without its own entry: the header avatar opens it. Its
 * trigger only declares the route to the tabs.
 */
const HIDDEN = { display: 'none' } as const;

/**
 * The screens' container must not grow past the window: expo-router gives it flexShrink 0 and
 * no basis, so in the phone's column it took the whole height of the page, the screen's
 * ScrollView never scrolled and the tab bar was pushed out of view (#148). Grow into the space
 * left, shrink to it, and let the screen scroll inside.
 */
const SLOT = { flex: 1, flexShrink: 1, flexBasis: 0, minHeight: 0, minWidth: 0 } as const;
