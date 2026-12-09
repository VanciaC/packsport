import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import type { components } from '@/shared/api/schema';
import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar } from '@/shared/ui';

import { cardAtout, cardSubtitle, formatRating } from '../model/cardDisplay';
import { CategoryGrid } from './CategoryGrid';
import { OverallGauge } from './OverallGauge';
import { StatTotals } from './StatTotals';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * The top of "Mon Pack" on a phone: the player's photo, name and "atout" (US-56, hidden while
 * empty) beside the overall rating, a yellow ring that fills up to it; under them, across the
 * card's width, the category tiles, the stat totals and the counters. All on a panel with the
 * sport's ball drawn in the corner. The ball is the default background; a player's own background
 * comes with US-57 (#114). `signers`, at the bottom, is who signed their rating (#222).
 */
export function IdentityCard({
  card,
  selected,
  onSelect,
  signers,
}: {
  card: PlayerCard;
  /** At the bottom, under the counters: the signers, which turn the card over (#222). */
  signers?: ReactNode;
  /** The branch chosen on the radar chart: the matching tile is filled. */
  selected?: number;
  /** Tapping a category tile selects that branch on the radar chart (#140). */
  onSelect?: (index: number) => void;
}) {
  const { overallValue, matchesRated = 0, ratedBy = 0, fairPlay, displayName, handle } = card;
  const atout = cardAtout(card.atout);

  return (
    <View className="relative gap-3 overflow-hidden rounded-3xl border border-line bg-surface p-4">
      <BallMark />

      <View className="flex-row items-center gap-3">
        <Avatar name={displayName ?? ''} photoUri={apiUrl(card.photoUrl)} size={56} />
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="font-display-bold text-3xl uppercase leading-none text-ink"
          >
            {displayName}
          </Text>
          {handle || card.position || card.strongFoot ? (
            <Text numberOfLines={1} className="font-body text-sm text-ink-muted">
              {cardSubtitle(handle, card.position, card.strongFoot)}
            </Text>
          ) : null}
          {atout ? (
            <Text
              numberOfLines={1}
              className="mt-0.5 font-body-bold text-xs uppercase tracking-wide text-brand"
            >
              {atout}
            </Text>
          ) : null}
        </View>
        <OverallGauge value={overallValue} />
      </View>

      <CategoryGrid
        categories={card.categories ?? []}
        tone="surface"
        selected={selected}
        onSelect={onSelect}
      />
      <StatTotals card={card} tone="surface" />
      <View className="flex-row gap-2 border-t border-line pt-3">
        <Counter
          value={String(card.matchesPlayed ?? 0)}
          label={(card.matchesPlayed ?? 0) > 1 ? 'Matchs joués' : 'Match joué'}
        />
        <Counter value={String(matchesRated)} label="Matchs notés" />
        <Counter value={String(ratedBy)} label={ratedBy > 1 ? 'Votants' : 'Votant'} />
        <Counter value={formatRating(fairPlay?.value)} label="Fair-play" />
      </View>
      {signers}
    </View>
  );
}

function Counter({ value, label }: { value: string; label: string }) {
  return (
    <View className="min-w-0 flex-1">
      <Text className="font-display-bold text-2xl text-ink">{value}</Text>
      {/* Two lines on a phone: "Matchs notés" reads whole instead of "Matchs …". */}
      <Text numberOfLines={2} className="font-body text-[11px] leading-[14px] text-ink-muted">
        {label}
      </Text>
    </View>
  );
}

/** The football in the top right corner of the mock-up, in the border colour so text stays readable over it. */
function BallMark() {
  const { colors } = useTheme();
  return (
    <View
      pointerEvents="none"
      className="absolute -right-8 -top-6"
      // Faint (#254): the overall rating's ring sits in front of it.
      style={{ opacity: 0.35, transform: [{ rotate: '-14deg' }] }}
    >
      <Svg width={170} height={170} viewBox="0 0 100 100" fill="none">
        <Circle cx={50} cy={50} r={44} stroke={colors.line} strokeWidth={5} />
        <Polygon points="50,33 66,45 60,64 40,64 34,45" fill={colors.line} />
        <Path
          d="M50 33V8M66 45l22-8M60 64l14 20M40 64L26 84M34 45l-22-8"
          stroke={colors.line}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
