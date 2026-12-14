import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  EqualGrid,
  NATIVE_DRIVER,
  Notice,
  PageHeader,
  Screen,
  THIN_SCROLLBAR,
  Title,
  useWideLayout,
} from '@/shared/ui';

import { useMarkBadgesSeen, useMyBadges } from '../api/useBadges';
import { BadgeDetail } from '../components/BadgeDetail';
import { BadgeTile, BadgeTileSkeleton, TILE_HEIGHT } from '../components/BadgeTile';
import { PackTabs } from '../components/PackTabs';
import { TIER_FILL } from '../components/tierColors';
import {
  filterCounts,
  newBadges,
  showcase,
  tierCounts,
  TIERS,
  TIER_LABELS,
  type Badge,
  type BadgeFilter,
} from '../model/badges';

/** The narrowest a tile gets: two side by side on the smallest phone, five on a wide window. */
const TILE_MIN = 150;
/** Rows of tiles shown at first, and added each time the bottom of the page gets close. */
const FIRST_ROWS = 3;
const MORE_ROWS = 3;
/** How long the next rows show as loading tiles before they appear, in ms: seen, not waited for. */
const LOADING_MS = 450;
/**
 * How long the page takes to slide in, in ms (#56): until then the grid is plain placeholder
 * tiles, light to move; the badges, their gradients and effects, come once it has landed.
 */
const ARRIVAL_MS = 320;
/** How long the badges take to fade in over their placeholders. */
const REVEAL_MS = 220;

/**
 * "Badges", a tab of "Mon Pack" (US-35, #56): a showcase of every badge, mine lit and the others
 * dimmed with how far along I am. On top, how many I have and at which levels; then a filter by
 * family and the grid, mine first. A tile opens the badge up close. The ones unlocked since my
 * last visit say "Nouveau" for the whole visit; they stop being news when I leave the page.
 */
export function BadgesScreen() {
  const { colors } = useTheme();
  const badges = useMyBadges(DEFAULT_SPORT);
  const { mutate: markSeen } = useMarkBadgesSeen(DEFAULT_SPORT);
  const [filter, setFilter] = useState<BadgeFilter>('ALL');
  // #56: the grid shows a few rows, then more as the page scrolls down.
  // As many rows as the window holds from the start, so the first ones don't arrive in a cascade.
  const { height: windowHeight } = useWindowDimensions();
  const firstRows = Math.max(FIRST_ROWS, Math.ceil(windowHeight / (TILE_HEIGHT + 12)));
  const [rows, setRows] = useState(firstRows);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  // Placeholders while the page first slides in, then the badges fade in (#56). The grid then
  // stays: unmounting it on leaving would weigh on the page arriving instead.
  const [ready, setReady] = useState(false);
  const [reveal] = useState(() => new Animated.Value(0));
  useFocusEffect(
    useCallback(() => {
      if (ready) return undefined;
      const arrived = setTimeout(() => {
        setReady(true);
        Animated.timing(reveal, {
          toValue: 1,
          duration: REVEAL_MS,
          useNativeDriver: NATIVE_DRIVER,
        }).start();
      }, ARRIVAL_MS);
      return () => clearTimeout(arrived);
    }, [ready, reveal]),
  );
  const [open, setOpen] = useState<Badge | null>(null);
  const [width, setWidth] = useState(0);
  const list = badges.data;
  const anyNew = list ? newBadges(list).length > 0 : false;

  // They stay "Nouveau" for the whole visit, and stop being news once I leave the page.
  useFocusEffect(
    useCallback(() => {
      if (!anyNew) return undefined;
      return () => markSeen();
    }, [anyNew, markSeen]),
  );

  const header = (
    <>
      <PageHeader action={<MyAvatarLink />}>
        <Title>Mon Pack</Title>
      </PageHeader>
      <PackTabs current="badges" />
    </>
  );

  if (!list) {
    return (
      <Screen insideTabs top={header}>
        {badges.isError ? (
          <Notice tone="error" message="Tes badges n’ont pas pu être chargés. Réessaie." />
        ) : (
          <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
        )}
      </Screen>
    );
  }

  const columns = Math.max(2, Math.floor((width + 12) / (TILE_MIN + 12)));
  const shown = showcase(list, filter);
  const visible = shown.slice(0, rows * columns);
  const more = visible.length < shown.length;
  return (
    <Screen
      insideTabs
      top={header}
      onNearEnd={() => {
        if (!more || timer.current) return;
        setLoading(true);
        timer.current = setTimeout(() => {
          timer.current = null;
          setRows((current) => current + MORE_ROWS);
          setLoading(false);
        }, LOADING_MS);
      }}
    >
      <Summary badges={list} />
      <Filters
        badges={list}
        value={filter}
        onChange={(next) => {
          setFilter(next);
          setRows(firstRows);
          if (timer.current) clearTimeout(timer.current);
          timer.current = null;
          setLoading(false);
        }}
      />
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          ready ? (
            // Styled inline: className is not applied to Animated views.
            <Animated.View
              style={{
                opacity: reveal,
                transform: [
                  { translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) },
                ],
              }}
            >
              <EqualGrid columns={columns}>
                {visible.map((badge, index) => (
                  <BadgeTile key={badge.code ?? `secret-${index}`} badge={badge} onOpen={setOpen} />
                ))}
              </EqualGrid>
            </Animated.View>
          ) : (
            <EqualGrid columns={columns}>
              {visible.map((badge, index) => (
                <BadgeTileSkeleton key={badge.code ?? `secret-${index}`} pulse={false} />
              ))}
            </EqualGrid>
          )
        ) : null}
        {/* The next row, as loading tiles: it pulses while the badges come (#56). */}
        {width > 0 && more ? (
          <View
            className="mt-3"
            accessibilityLabel={loading ? 'Chargement des badges suivants' : undefined}
          >
            <EqualGrid columns={columns}>
              {Array.from(
                { length: Math.min(columns, shown.length - visible.length) },
                (_, index) => (
                  <BadgeTileSkeleton key={index} />
                ),
              )}
            </EqualGrid>
          </View>
        ) : null}
      </View>
      {open ? <BadgeDetail badge={open} onClose={() => setOpen(null)} /> : null}
    </Screen>
  );
}

/** How many badges I have out of all, and how many at each level: what my collection weighs. */
function Summary({ badges }: { badges: Badge[] }) {
  const unlocked = badges.filter((badge) => badge.level > 0).length;
  const { tiers, single } = tierCounts(badges);
  return (
    <View className="gap-3 rounded-2xl border border-line bg-surface p-4">
      <View className="flex-row items-end gap-2">
        <Text className="font-display text-5xl leading-[52px] text-ink">{unlocked}</Text>
        <Text className="pb-1.5 font-body-semibold text-sm text-ink-muted">
          badge{unlocked > 1 ? 's' : ''} sur {badges.length}
        </Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-raised">
        <View
          className="h-full rounded-full bg-brand"
          style={{ width: `${(unlocked / Math.max(1, badges.length)) * 100}%` }}
        />
      </View>
      <View className="flex-row flex-wrap gap-2">
        {TIERS.map((tier) => (
          <View
            key={tier}
            accessible
            accessibilityLabel={`${tiers[tier]} en ${TIER_LABELS[tier]}`}
            className={`flex-row items-center gap-1.5 rounded-full bg-raised px-2.5 py-1 ${
              tiers[tier] === 0 ? 'opacity-50' : ''
            }`}
          >
            <View className={`h-3 w-3 rounded-full ${TIER_FILL[tier]}`} />
            <Text className="font-body-semibold text-xs text-ink">
              {TIER_LABELS[tier]} {tiers[tier]}
            </Text>
          </View>
        ))}
        <View
          accessible
          accessibilityLabel={`${single} badges sans palier`}
          className="flex-row items-center gap-1.5 rounded-full bg-raised px-2.5 py-1"
        >
          <View className="h-3 w-3 rounded-full border-2 border-highlight bg-on-highlight" />
          <Text className="font-body-semibold text-xs text-ink">Sans palier {single}</Text>
        </View>
      </View>
      <Text className="font-body text-sm leading-5 text-ink-muted">
        Ils se débloquent tout seuls à chaque match validé. Touche un badge pour voir comment
        l’obtenir.
      </Text>
    </View>
  );
}

/** Every badge, or one family, each with how many I have of it. */
function Filters({
  badges,
  value,
  onChange,
}: {
  badges: Badge[];
  value: BadgeFilter;
  onChange: (filter: BadgeFilter) => void;
}) {
  const wide = useWideLayout();
  const chips = filterCounts(badges).map((option) => {
    const selected = option.filter === value;
    return (
      <Pressable
        key={option.filter}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        accessibilityLabel={`${option.label}, ${option.unlocked} sur ${option.total}`}
        onPress={() => onChange(option.filter)}
        className={`flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 ${
          selected ? 'border-brand bg-brand' : 'border-line bg-surface active:bg-raised'
        }`}
      >
        <Text className={`font-body-semibold text-sm ${selected ? 'text-on-brand' : 'text-ink'}`}>
          {option.label}
        </Text>
        <Text
          className={`font-body-semibold text-xs ${selected ? 'text-on-brand' : 'text-ink-muted'}`}
        >
          {option.unlocked}/{option.total}
        </Text>
      </Pressable>
    );
  });
  // A wide window has room for every family on one or two lines; a phone scrolls them.
  if (wide) {
    return (
      <View
        accessibilityRole="tablist"
        accessibilityLabel="Familles de badges"
        className="flex-row flex-wrap gap-2"
      >
        {chips}
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className={THIN_SCROLLBAR}
      contentContainerClassName="gap-2"
      accessibilityRole="tablist"
      accessibilityLabel="Familles de badges"
    >
      {chips}
    </ScrollView>
  );
}
