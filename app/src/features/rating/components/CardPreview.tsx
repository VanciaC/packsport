import { router, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import { useTheme } from '@/shared/theme';
import { Notice } from '@/shared/ui';

import { usePlayerCard } from '../api/usePlayerCard';
import { formatRating } from '../model/cardDisplay';
import { CategoryGrid } from './CategoryGrid';
import { OverallGauge } from './OverallGauge';

/**
 * The player card in short, for the home screen: the overall rating as on the card (#254), a
 * ring that fills up to it, next to the sport and the counters; then one tile per radar
 * category. The full card with its radar chart is its own screen (US-29, US-48).
 */
export function CardPreview({
  playerId,
  sportCode,
  href,
}: {
  playerId?: string;
  sportCode: string;
  /** Where the overall rating leads (#221): the card, from the home page. */
  href?: Href;
}) {
  const { colors } = useTheme();
  const card = usePlayerCard(playerId, sportCode);
  const sport = useSport(sportCode);

  if (card.isPending) {
    return <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de ta carte" />;
  }
  if (card.isError || !card.data) {
    return <Notice tone="error" message="Ta carte n’a pas pu être chargée. Réessaie plus tard." />;
  }

  const { overallValue, matchesRated = 0, ratedBy = 0, categories = [], fairPlay } = card.data;
  const unlocked = overallValue !== null && overallValue !== undefined;

  return (
    <View className="gap-3">
      <Pressable
        accessibilityRole={href ? 'link' : undefined}
        accessibilityLabel={href ? 'Ouvrir ma carte' : undefined}
        disabled={!href}
        onPress={href ? () => router.push(href) : undefined}
        className="rounded-3xl active:opacity-90"
      >
        <View className="flex-row items-center gap-4 rounded-3xl border border-line bg-surface p-4">
          <OverallGauge value={overallValue} />
          <View className="min-w-0 flex-1 gap-3">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="font-display-bold text-2xl uppercase leading-none text-ink">
                Ma note
              </Text>
              {sport.data?.name ? (
                <Text className="font-body-bold text-xs uppercase tracking-wide text-ink-muted">
                  {sport.data.name}
                </Text>
              ) : null}
            </View>
            {unlocked ? (
              <View className="flex-row gap-2">
                <Counter value={String(matchesRated)} label="Matchs notés" />
                <Counter value={String(ratedBy)} label={ratedBy > 1 ? 'Votants' : 'Votant'} />
                <Counter value={formatRating(fairPlay?.value)} label="Fair-play" />
              </View>
            ) : (
              <Text className="font-body-medium text-sm text-ink-muted">
                Ta note s’affiche dès que 3 joueurs t’ont noté.
              </Text>
            )}
          </View>
        </View>
      </Pressable>

      {/* The same tiles as on the card, gauges included (#148). */}
      <CategoryGrid categories={categories} tone="surface" />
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
