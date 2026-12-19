import { useFocusEffect } from 'expo-router';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { FirstTip } from '@/features/account';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  EqualGrid,
  NATIVE_DRIVER,
  Notice,
  SectionStage,
  Segmented,
  useNearEnd,
  useScreenScroll,
  useWideLayout,
} from '@/shared/ui';

import { useMarkBadgesSeen, useMyBadges } from '../api/useBadges';
import { BadgeCeremony } from '../components/BadgeCeremony';
import { BadgeDetail } from '../components/BadgeDetail';
import { BadgeTile, BadgeTileSkeleton, TILE_HEIGHT } from '../components/BadgeTile';
import { TIER_FILL } from '../components/tierColors';
import {
  emptyTierText,
  filterCounts,
  newBadges,
  showcase,
  tierCounts,
  TIERS,
  TIER_LABELS,
  type Badge,
  type BadgeFilter,
  type TierFilter,
} from '../model/badges';
import { unlockKey } from '../model/ceremony';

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
 * "Badges", a section of "Mon Pack" (US-35, #56): a showcase of every badge, mine lit and the others
 * dimmed with how far along I am. On top, how many I have and at which levels; then a filter by
 * family and the grid, mine first. A tile opens the badge up close. The ones unlocked since my
 * last visit are revealed by a ceremony as I arrive (#315); the levels of the summary filter too.
 */
export function BadgesSection() {
  const { colors } = useTheme();
  const wide = useWideLayout();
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
  // Placeholders while the section slides in, then the badges fade in (#56): the slide stays
  // light, the tiles with their gradients and effects come once it has landed.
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
  const [tier, setTier] = useState<TierFilter | null>(null);
  const screen = useScreenScroll();
  // What the ceremony already showed: it stays news until the API has answered.
  const [celebrated, setCelebrated] = useState<readonly string[]>([]);
  const [here, setHere] = useState(false);
  const fresh = list
    ? newBadges(list).filter((badge) => !celebrated.includes(unlockKey(badge)))
    : [];

  // The ceremony plays on this page only, never over another one after a refresh.
  useFocusEffect(
    useCallback(() => {
      setHere(true);
      return () => setHere(false);
    }, []),
  );

  // Another list comes in: from its first rows.
  const restart = () => {
    setRows(firstRows);
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setLoading(false);
  };

  const columns = Math.max(2, Math.floor((width + 12) / (TILE_MIN + 12)));
  const shown = list ? showcase(list, filter, tier) : [];
  const visible = shown.slice(0, rows * columns);
  const more = visible.length < shown.length;
  useNearEnd(() => {
    if (!more || timer.current) return;
    setLoading(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setRows((current) => current + MORE_ROWS);
      setLoading(false);
    }, LOADING_MS);
  });

  if (!list) {
    return (
      <>
        {badges.isError ? (
          <Notice tone="error" message="Tes badges n’ont pas pu être chargés. Réessaie." />
        ) : (
          <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
        )}
      </>
    );
  }

  return (
    <>
      {/* #371: the first time, how badges unlock, pointing down at the counts. */}
      <FirstTip tip="BADGES" point="down" />
      <Summary
        badges={list}
        tier={tier}
        onTier={(next) => {
          screen?.keepSteady();
          setTier(next);
          restart();
        }}
      />
      {/* The page stays put when a smaller family comes in, like the filters of "Mes matchs". */}
      <SectionStage
        section={`${filter}-${tier}`}
        gap={wide ? 24 : 20}
        header={
          <Filters
            badges={list}
            tier={tier}
            value={filter}
            onChange={(next) => {
              setFilter(next);
              restart();
            }}
          />
        }
      >
        {tier && shown.length === 0 ? (
          <Text className="py-6 text-center font-body text-base leading-6 text-ink-muted">
            {emptyTierText(tier, filter)}
          </Text>
        ) : null}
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
                    <BadgeTile
                      key={badge.code ?? `secret-${index}`}
                      badge={badge}
                      onOpen={setOpen}
                    />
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
      </SectionStage>
      {here && ready && fresh.length > 0 ? (
        <BadgeCeremony
          badges={fresh}
          onClose={(shownBadges) => {
            setCelebrated((current) => [...current, ...shownBadges.map(unlockKey)]);
            markSeen();
          }}
        />
      ) : null}
      {open ? <BadgeDetail badge={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/**
 * How many badges I have out of all, and how many at each level: what my collection weighs. A
 * level is also a filter of the grid (#315): a tap shows only its badges, another one all of them.
 */
function Summary({
  badges,
  tier: chosen,
  onTier,
}: {
  badges: Badge[];
  tier: TierFilter | null;
  onTier: (tier: TierFilter | null) => void;
}) {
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
        {[...TIERS, 'SINGLE' as const].map((tier) => (
          <TierPill
            key={tier}
            tier={tier}
            count={tier === 'SINGLE' ? single : tiers[tier]}
            selected={chosen === tier}
            onPress={() => onTier(chosen === tier ? null : tier)}
          />
        ))}
      </View>
      <Text className="font-body text-sm leading-5 text-ink-muted">
        Touche un rang pour ne voir que ses badges, et un badge pour voir comment l’obtenir.
      </Text>
    </View>
  );
}

/** A level with how many badges I have there; chosen, it lights up and shows how to undo it. */
function TierPill({
  tier,
  count,
  selected,
  onPress,
}: {
  tier: TierFilter;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const label = tier === 'SINGLE' ? 'Sans palier' : TIER_LABELS[tier];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count} badge${count > 1 ? 's' : ''}`}
      accessibilityHint={selected ? 'Montre tous les rangs' : 'Ne montre que ce rang'}
      aria-selected={selected}
      onPress={onPress}
      className={`min-h-9 flex-row items-center gap-1.5 rounded-full border px-3 ${
        selected ? 'border-brand bg-brand' : 'border-line bg-raised active:border-brand'
      } ${count === 0 && !selected ? 'opacity-60' : ''}`}
    >
      <View
        className={`h-3 w-3 rounded-full ${
          tier === 'SINGLE'
            ? 'border-2 border-highlight bg-on-highlight'
            : selected
              ? `border border-on-highlight ${TIER_FILL[tier]}`
              : TIER_FILL[tier]
        }`}
      />
      <Text className={`font-body-semibold text-xs ${selected ? 'text-on-brand' : 'text-ink'}`}>
        {label} {count}
      </Text>
      {selected ? <X size={13} color={colors['on-brand']} strokeWidth={3} /> : null}
    </Pressable>
  );
}

/** Every badge, or one family, each with how many I have of it. */
function Filters({
  badges,
  tier,
  value,
  onChange,
}: {
  badges: Badge[];
  tier: TierFilter | null;
  value: BadgeFilter;
  onChange: (filter: BadgeFilter) => void;
}) {
  // The same pill as the periods of the card and the history, each family at the width of its
  // name; on a phone they scroll sideways, the chosen one brought to the middle.
  return (
    <Segmented
      label="Familles de badges"
      value={value}
      onChange={onChange}
      fit="content"
      options={filterCounts(badges, tier).map((option) => ({
        value: option.filter,
        label: option.label,
        detail: tier ? String(option.unlocked) : `${option.unlocked}/${option.total}`,
      }))}
    />
  );
}
