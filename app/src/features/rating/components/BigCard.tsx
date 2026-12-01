import { Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import type { components } from '@/shared/api/schema';
import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar } from '@/shared/ui';

import { cardAtout, cardSubtitle, formatRating } from '../model/cardDisplay';
import { CategoryGrid } from './CategoryGrid';
import { StatTotals } from './StatTotals';

type PlayerCard = components['schemas']['PlayerCardResponse'];

/**
 * The player card of the desktop mock-up (#123): one big yellow card, the overall rating and
 * the photo on top, the name, "atout" (US-56, hidden while empty) and counters at the bottom,
 * the ball faintly in the corner. On a phone, `IdentityCard` shows the same data in a compact
 * row.
 */
export function BigCard({
  card,
  selected,
  onSelect,
}: {
  card: PlayerCard;
  /** The branch chosen on the radar chart: the matching tile is filled. */
  selected?: number;
  /** Tapping a category tile selects that branch on the radar chart (#140). */
  onSelect?: (index: number) => void;
}) {
  const { colors } = useTheme();
  const { overallValue, matchesRated = 0, ratedBy = 0, fairPlay, displayName, handle } = card;
  const unlocked = overallValue !== null && overallValue !== undefined;
  const atout = cardAtout(card.atout);

  return (
    <View className="relative min-h-[380px] flex-1 justify-between overflow-hidden rounded-[28px] bg-highlight p-7">
      <View
        pointerEvents="none"
        className="absolute -right-16 -top-12 opacity-10"
        style={{ transform: [{ rotate: '-14deg' }] }}
      >
        <Svg width={260} height={260} viewBox="0 0 100 100" fill="none">
          <Circle cx={50} cy={50} r={44} stroke={colors['on-highlight']} strokeWidth={5} />
          <Polygon points="50,33 66,45 60,64 40,64 34,45" fill={colors['on-highlight']} />
          <Path
            d="M50 33V8M66 45l22-8M60 64l14 20M40 64L26 84M34 45l-22-8"
            stroke={colors['on-highlight']}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        </Svg>
      </View>

      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text
            accessibilityLabel={
              unlocked
                ? `Note globale ${formatRating(overallValue)} sur 10`
                : 'Note globale masquée'
            }
            className="font-display text-[110px] leading-[100px] text-on-highlight"
          >
            {formatRating(overallValue)}
          </Text>
          <Text className="font-body-bold text-xs uppercase tracking-[1.5px] text-on-highlight">
            Note globale
          </Text>
          {unlocked ? null : (
            <Text className="mt-2 font-body-medium text-sm text-on-highlight">
              Ta note s’affiche dès que 3 joueurs t’ont noté.
            </Text>
          )}
        </View>
        <Avatar
          name={displayName ?? ''}
          photoUri={apiUrl(card.photoUrl)}
          size={104}
          ring="on-highlight"
        />
      </View>

      <View>
        <Text
          numberOfLines={1}
          className="font-display text-[44px] uppercase leading-[46px] text-on-highlight"
        >
          {displayName}
        </Text>
        {handle || card.position || card.strongFoot ? (
          <Text numberOfLines={1} className="font-body-semibold text-sm text-on-highlight">
            {cardSubtitle(handle, card.position, card.strongFoot)}
          </Text>
        ) : null}
        {atout ? (
          <Text
            numberOfLines={1}
            className="mt-2 font-body-bold text-xs uppercase tracking-[1.5px] text-on-highlight"
          >
            {atout}
          </Text>
        ) : null}
        <View className="mt-4">
          <CategoryGrid
            categories={card.categories ?? []}
            tone="highlight"
            selected={selected}
            onSelect={onSelect}
          />
        </View>
        <View className="mt-3">
          <StatTotals card={card} tone="highlight" />
        </View>
        <View className="mt-3 flex-row gap-2 border-t-2 border-on-highlight pt-3.5">
          <Counter
            value={String(card.matchesPlayed ?? 0)}
            label={(card.matchesPlayed ?? 0) > 1 ? 'Matchs joués' : 'Match joué'}
          />
          <Counter value={String(matchesRated)} label="Matchs notés" />
          <Counter value={String(ratedBy)} label={ratedBy > 1 ? 'Votants' : 'Votant'} />
          <Counter value={formatRating(fairPlay?.value)} label="Fair-play" />
        </View>
      </View>
    </View>
  );
}

function Counter({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1">
      <Text className="font-display text-3xl text-on-highlight">{value}</Text>
      <Text className="font-body-semibold text-xs text-on-highlight">{label}</Text>
    </View>
  );
}
