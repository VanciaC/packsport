import { Redirect, router, usePathname } from 'expo-router';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { SideNavProfile, useAuth, WelcomeTourOnce } from '@/features/account';
import { badgeNews, useMyBadges } from '@/features/badge';
import { useFriends } from '@/features/friend';
import { NewsProvider } from '@/features/home';
import {
  followUpCount,
  useMatchFollowUps,
  useMatchInvitations,
  useOpponentRequests,
  useScoreContests,
} from '@/features/match';
import { useRefreshPushDevice } from '@/features/notification';
import { useCardNewsLabel, useLeftToRate } from '@/features/rating';
import { useSport } from '@/features/sport';
import { useChallenges, useTeamInvitations } from '@/features/team';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  pageMotion,
  PageMotionContext,
  SideNav,
  SideNavItem,
  Tab,
  TabAction,
  TabBar,
  TabSwipeArea,
  useWideLayout,
} from '@/shared/ui';

/**
 * Screens for logged-in players: the "(signed-in)" folder groups them without adding to the URL.
 * Like a Laravel route group behind the `auth` middleware.
 *
 * Expo Router's headless tabs give the routing (each TabTrigger is a route of this folder) and
 * leave the look to us: the bottom tab bar of the phone mock-ups, or on a wide window the
 * sidebar of the desktop mock-up (#123). Both list the same routes. "Mes matchs" counts the challenges and
 * match invitations to answer. "Noter" shows how many teammates
 * are left to rate (#128), "Mon Pack" a "NEW" sticker when ratings or a new card arrived since the last look (#188).
 * "Mes équipes" and "Mes amis" (#233): one "Social" tab on a phone, two entries right above the
 * profile in the sidebar.
 * The tabs keep the pages visited (`options={{ backBehavior: 'history' }}`, #224): going back returns to the page
 * the player came from, not to the first tab.
 * Each page comes in from the side of the tab pressed, along the tab bar or down the sidebar
 * (#285): `PageMotionContext` tells the screens where the player comes from.
 * `NewsProvider` works out the news once (#392): "Du nouveau !" on the home page and the panel
 * under each main page's title read it.
 */
export default function SignedInLayout() {
  const { status } = useAuth();
  const { colors } = useTheme();
  const wide = useWideLayout();
  const leftToRate = useLeftToRate(status === 'signedIn');
  // #381: this device's push subscription, sent again at each start.
  useRefreshPushDevice(status === 'signedIn');
  const cardNews = useCardNewsLabel(DEFAULT_SPORT, status === 'signedIn');
  // #86: friend requests and team invitations waiting for an answer.
  const friendRequests = useFriends(status === 'signedIn').data?.incoming?.length ?? 0;
  const teamInvitations = useTeamInvitations(status === 'signedIn').data?.length ?? 0;
  // What waits on the matches page, as "Du nouveau !" says: challenges to answer, match
  // invitations, matches my team was declared the opponent of (#270), contested scores (#297),
  // scores to confirm and stats to enter (#349).
  const followUps = useMatchFollowUps(status === 'signedIn').data;
  const matchNews =
    // #373: my own stats asked and their corrections; the matches someone put me in.
    (followUps ? followUpCount(followUps) : 0) +
    (useChallenges(status === 'signedIn').data?.received?.length ?? 0) +
    (useMatchInvitations(status === 'signedIn').data?.length ?? 0) +
    (useOpponentRequests(status === 'signedIn').data?.length ?? 0) +
    (useScoreContests(status === 'signedIn').data?.length ?? 0);
  // #56: "Mon Pack" holds the badges too: its sticker also says when new ones are unlocked.
  const newBadges =
    badgeNews(useMyBadges(DEFAULT_SPORT, status === 'signedIn').data ?? [])?.count ?? 0;
  const packNews = cardNews ?? (newBadges > 0 ? 'nouveaux badges' : null);
  const sport = useSport(DEFAULT_SPORT);
  const pathname = usePathname();
  const inPack = PACK_PATHS.includes(pathname);
  const motion = useMemo(
    () =>
      wide
        ? pageMotion(SIDEBAR_ORDER, 'y', SIDEBAR_PARENTS)
        : pageMotion(TAB_BAR_ORDER, 'x', TAB_BAR_PARENTS),
    [wide],
  );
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
      <PageMotionContext.Provider value={motion}>
        <NewsProvider>
          <Tabs
            options={{ backBehavior: 'history' }}
            style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.canvas }}
          >
            <TabList asChild>
              <SideNav
                subtitle={sport.data?.name}
                footer={
                  // #233: the teams and the friends, two pages right above the player's own profile.
                  // Not TabTriggers: the tabs only read the triggers among the list's children, so
                  // the hidden ones below declare the routes and these entries navigate to them.
                  <View className="gap-1.5">
                    <SideNavItem
                      label="Mes équipes"
                      icon="team"
                      badge={teamInvitations}
                      isFocused={TEAM_PATHS.includes(pathname)}
                      onPress={() => router.navigate('/teams')}
                    />
                    <SideNavItem
                      label="Mes amis"
                      icon="user-plus"
                      badge={friendRequests}
                      isFocused={pathname === '/friends'}
                      onPress={() => router.navigate('/friends')}
                    />
                    <View className="h-3" />
                    <SideNavProfile active={pathname === '/profile'} />
                  </View>
                }
              >
                <TabTrigger name="index" href="/" asChild>
                  <SideNavItem label="Accueil" icon="home" />
                </TabTrigger>
                <TabTrigger name="card" href="/card" asChild>
                  <SideNavItem label="Mon Pack" icon="card" news={packNews} isFocused={inPack} />
                </TabTrigger>
                <TabTrigger name="rate" href="/rate" asChild>
                  <SideNavItem label="Noter" icon="star" badge={leftToRate} />
                </TabTrigger>
                <TabTrigger name="matches" href="/matches" asChild>
                  <SideNavItem label="Mes matchs" icon="calendar" badge={matchNews} />
                </TabTrigger>
                <TabTrigger name="badges" href="/badges" style={HIDDEN} />
                <TabTrigger name="profile" href="/profile" style={HIDDEN} />
                <TabTrigger name="how-it-works" href="/how-it-works" style={HIDDEN} />
                <TabTrigger name="self-assessment" href="/self-assessment" style={HIDDEN} />
                <TabTrigger name="card-look" href="/card-look" style={HIDDEN} />
                <TabTrigger name="new-match" href="/new-match" style={HIDDEN} />
                <TabTrigger name="challenge" href="/challenge" style={HIDDEN} />
                <TabTrigger name="match" href="/match" style={HIDDEN} />
                <TabTrigger name="card-history" href="/card-history" style={HIDDEN} />
                <TabTrigger name="match-card" href="/match-card" style={HIDDEN} />
                <TabTrigger name="social" href="/social" style={HIDDEN} />
                <TabTrigger name="teams" href="/teams" style={HIDDEN} />
                <TabTrigger name="friends" href="/friends" style={HIDDEN} />
                <TabTrigger name="team" href="/team" style={HIDDEN} />
                <TabTrigger name="player" href="/player" style={HIDDEN} />
                <TabTrigger name="new-team" href="/new-team" style={HIDDEN} />
              </SideNav>
            </TabList>
            <TabSlot style={SLOT} />
          </Tabs>
          {/* #371: once, after sign-up. */}
          <WelcomeTourOnce />
        </NewsProvider>
      </PageMotionContext.Provider>
    );
  }

  return (
    <PageMotionContext.Provider value={motion}>
      <NewsProvider>
        <Tabs
          options={{ backBehavior: 'history' }}
          style={{ flex: 1, backgroundColor: colors.canvas }}
        >
          {/* #289: two fingers swiping sideways turn to the tab beside. */}
          <TabSwipeArea tabs={TAB_BAR_ORDER} parents={TAB_BAR_PARENTS}>
            <TabSlot style={SLOT} />
          </TabSwipeArea>
          <TabList asChild>
            <TabBar hidden={pathname === '/card-look'}>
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
                <Tab label="Mon Pack" icon="card" news={packNews} isFocused={inPack} />
              </TabTrigger>
              {/* #233: the teams and the friends share one tab on a phone; the badges are a tab of "Mon Pack" (#56). */}
              <TabTrigger name="social" href="/social" asChild>
                <Tab label="Social" icon="team" badge={teamInvitations + friendRequests} />
              </TabTrigger>
              <TabTrigger name="profile" href="/profile" style={HIDDEN} />
              <TabTrigger name="how-it-works" href="/how-it-works" style={HIDDEN} />
              <TabTrigger name="self-assessment" href="/self-assessment" style={HIDDEN} />
              <TabTrigger name="card-look" href="/card-look" style={HIDDEN} />
              <TabTrigger name="new-match" href="/new-match" style={HIDDEN} />
              <TabTrigger name="challenge" href="/challenge" style={HIDDEN} />
              <TabTrigger name="match" href="/match" style={HIDDEN} />
              <TabTrigger name="card-history" href="/card-history" style={HIDDEN} />
              <TabTrigger name="badges" href="/badges" style={HIDDEN} />
              <TabTrigger name="match-card" href="/match-card" style={HIDDEN} />
              <TabTrigger name="teams" href="/teams" style={HIDDEN} />
              <TabTrigger name="friends" href="/friends" style={HIDDEN} />
              <TabTrigger name="team" href="/team" style={HIDDEN} />
              <TabTrigger name="player" href="/player" style={HIDDEN} />
              <TabTrigger name="new-team" href="/new-team" style={HIDDEN} />
            </TabBar>
          </TabList>
        </Tabs>
        <WelcomeTourOnce />
      </NewsProvider>
    </PageMotionContext.Provider>
  );
}

/**
 * "Réglages" (#20, #223) is a tab route without its own entry: the header avatar opens it. Its
 * trigger only declares the route to the tabs.
 */
const HIDDEN = { display: 'none' } as const;

/** The tab pages in their order on screen: a page comes in from the side of the tab pressed. */
const TAB_BAR_ORDER = ['/', '/matches', '/rate', '/card', '/social'];
const SIDEBAR_ORDER = ['/', '/card', '/rate', '/matches', '/teams', '/friends', '/profile'];

/**
 * The tab each other page belongs under (#289): a swipe turns from it, and a tab comes in from
 * its side when the player comes from one of its pages.
 */
const TAB_BAR_PARENTS = {
  '/match': '/matches',
  '/match-card': '/matches',
  '/new-match': '/matches',
  '/challenge': '/matches',
  '/card-history': '/card',
  '/badges': '/card',
  '/self-assessment': '/card',
  '/card-look': '/card',
  '/teams': '/social',
  '/friends': '/social',
  '/team': '/social',
  '/new-team': '/social',
  '/player': '/social',
};
const SIDEBAR_PARENTS = {
  '/match': '/matches',
  '/match-card': '/matches',
  '/new-match': '/matches',
  '/challenge': '/matches',
  '/card-history': '/card',
  '/badges': '/card',
  '/self-assessment': '/card',
  '/card-look': '/card',
  '/team': '/teams',
  '/new-team': '/teams',
  '/player': '/friends',
};

/** The tabs of "Mon Pack" (#56): its entry shows as the current one on each. */
const PACK_PATHS = ['/card', '/card-history', '/badges', '/card-look'];

/** The pages under "Mes équipes" in the sidebar: the entry shows as the current one there. */
const TEAM_PATHS = ['/teams', '/team', '/new-team'];

/**
 * The screens' container must not grow past the window: expo-router gives it flexShrink 0 and
 * no basis, so in the phone's column it took the whole height of the page, the screen's
 * ScrollView never scrolled and the tab bar was pushed out of view (#148). Grow into the space
 * left, shrink to it, and let the screen scroll inside.
 */
const SLOT = { flex: 1, flexShrink: 1, flexBasis: 0, minHeight: 0, minWidth: 0 } as const;
