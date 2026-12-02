import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useMe } from '@/features/account';
import { DEFAULT_SPORT } from '@/shared/config';
import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { BackButton, Notice, Screen, Title } from '@/shared/ui';

import { useCardComparison } from '../api/useCardComparison';
import { useCardHistory } from '../api/useCardHistory';
import { useMatchCard } from '../api/usePlayerCard';
import { CardBody } from '../components/CardBody';
import { historyRow } from '../model/cardHistory';
import { cardBasis } from '../model/cardPeriod';
import { radarLines, strongestIndex } from '../model/myCard';

/**
 * The card of one match (US-18), opened from the history: that match's ratings only, laid out
 * like "Ma carte", each value compared with the match before. Above the card, the match itself:
 * opponent, score and result, read from the history already loaded.
 */
export function MatchCardScreen() {
  const { colors } = useTheme();
  const { matchId = '' } = useLocalSearchParams<{ matchId?: string }>();
  const me = useMe();
  const card = useMatchCard(me.data?.playerId, DEFAULT_SPORT, matchId);
  const comparison = useCardComparison(DEFAULT_SPORT);
  const history = useCardHistory(DEFAULT_SPORT, 'ALL_TIME');
  const entry = history.data?.matches?.find((match) => match.matchId === matchId);
  const row = entry ? historyRow(entry) : null;
  const [picked, setSelected] = useState<number | null>(null);

  const header = (
    <View className="flex-row items-center gap-3">
      <BackButton label="Retour à l’historique" onPress={() => router.navigate('/card-history')} />
      <View className="flex-1">
        <Title subtitle={card.data ? cardBasis(1, 'MATCH', card.data.periodStart) : undefined}>
          Carte de match
        </Title>
      </View>
    </View>
  );

  if (card.isPending) {
    return (
      <Screen insideTabs>
        {header}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de la carte" />
      </Screen>
    );
  }
  if (card.isError || !card.data) {
    return (
      <Screen insideTabs>
        {header}
        <Notice
          tone={card.isError ? 'error' : 'info'}
          message={
            card.isError
              ? 'Cette carte n’a pas pu être chargée. Réessaie plus tard.'
              : `Pas de carte pour ce match : tu n’y as pas été ${agree(me.data?.sex, 'noté', 'notée')}, ou tes notes attendent que tu notes à ton tour.`
          }
        />
      </Screen>
    );
  }

  const lines = radarLines(card.data, comparison.data);
  const selected = Math.min(picked ?? strongestIndex(lines), lines.length - 1);
  const match = row ? (
    <View
      accessible
      accessibilityLabel={[row.opponent, row.result?.label, row.score].filter(Boolean).join(', ')}
      className="flex-row items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3"
    >
      <Text numberOfLines={1} className="flex-1 font-body-semibold text-base text-ink">
        {row.opponent}
      </Text>
      {row.score ? <Text className="font-display-bold text-2xl text-ink">{row.score}</Text> : null}
      {row.result ? (
        <Text className="font-body-semibold text-sm text-ink-muted">{row.result.label}</Text>
      ) : null}
    </View>
  ) : null;

  return (
    <Screen insideTabs>
      {header}
      <CardBody
        card={card.data}
        lines={lines}
        period="MATCH"
        selected={selected}
        onSelect={setSelected}
        top={match}
      />
    </Screen>
  );
}
