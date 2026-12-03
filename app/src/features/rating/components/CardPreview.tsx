import { router, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import { useTheme } from '@/shared/theme';
import { Card, Notice } from '@/shared/ui';

import { usePlayerCard } from '../api/usePlayerCard';
import { formatRating } from '../model/cardDisplay';
import { CategoryGrid } from './CategoryGrid';

/**
 * The player card in short, for the home screen: the yellow block of the mock-ups with the
 * overall rating out of 10, then one tile per radar category. The full card with its radar
 * chart is its own screen (US-29, US-48).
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
        className="rounded-2xl active:opacity-90"
      >
        <Card highlight>
          <View className="flex-row items-start justify-between">
            <View>
              <Text
                accessibilityLabel={
                  unlocked
                    ? `Note globale ${formatRating(overallValue)} sur 10`
                    : 'Note globale masquée'
                }
                className="font-display text-7xl leading-none text-on-highlight"
              >
                {formatRating(overallValue)}
              </Text>
              <Text className="font-body-bold text-xs uppercase tracking-widest text-on-highlight">
                Note globale
              </Text>
            </View>
            {sport.data?.name ? (
              <Text className="font-body-bold text-sm text-on-highlight">{sport.data.name}</Text>
            ) : null}
          </View>

          {unlocked ? null : (
            <Text className="font-body-medium text-sm text-on-highlight">
              Ta note s’affiche dès que 3 joueurs t’ont noté.
            </Text>
          )}

          <View className="flex-row border-t-2 border-on-highlight pt-3">
            <Counter value={String(matchesRated)} label="Matchs notés" />
            <Counter value={String(ratedBy)} label={ratedBy > 1 ? 'Votants' : 'Votant'} />
            <Counter value={formatRating(fairPlay?.value)} label="Fair-play" />
          </View>
        </Card>
      </Pressable>

      {/* The same tiles as on the card, gauges included (#148). */}
      <CategoryGrid categories={categories} tone="surface" />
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
