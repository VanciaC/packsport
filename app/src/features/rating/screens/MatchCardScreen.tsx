import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { MatchCard, useMyMatches } from '@/features/match';
import { DEFAULT_SPORT } from '@/shared/config';
import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { BackButton, Notice, Screen, Title } from '@/shared/ui';

import { useCardComparison } from '../api/useCardComparison';
import { useMatchCard } from '../api/usePlayerCard';
import { CardBody } from '../components/CardBody';
import { cardBasis } from '../model/cardPeriod';
import { radarLines, strongestIndex } from '../model/myCard';

/**
 * The card of one match (US-18), opened from the history: that match's ratings only, laid out
 * like "Ma carte", each value compared with the match before. Above the card, the match itself,
 * the same card as in "Mes matchs".
 */
export function MatchCardScreen() {
  const { colors } = useTheme();
  const { matchId = '' } = useLocalSearchParams<{ matchId?: string }>();
  const me = useMe();
  const card = useMatchCard(me.data?.playerId, DEFAULT_SPORT, matchId);
  const comparison = useCardComparison(DEFAULT_SPORT);
  const myMatches = useMyMatches();
  const myMatch = myMatches.data?.find((mine) => mine.id === matchId);
  const [picked, setSelected] = useState<number | null>(null);

  const header = (
    <View className="flex-row items-center justify-between gap-3">
      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        <BackButton
          label="Retour à l’historique"
          onPress={() => router.navigate('/card-history')}
        />
        <View className="min-w-0 flex-1">
          <Title subtitle={card.data ? cardBasis(1, 'MATCH', card.data.periodStart) : undefined}>
            Carte de match
          </Title>
        </View>
      </View>
      <MyAvatarLink />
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
  // The match itself above the card, the same card as in "Mes matchs". It opens the match page,
  // whose arrow comes back here. In its own View: the match card fills its parent's height.
  const match = myMatch ? (
    <View>
      <MatchCard
        match={myMatch}
        onPress={() =>
          router.push({ pathname: '/match', params: { id: matchId, from: 'match-card' } })
        }
      />
    </View>
  ) : null;

  return (
    <Screen insideTabs>
      {header}
      {match}
      <CardBody
        card={card.data}
        lines={lines}
        period="MATCH"
        selected={selected}
        onSelect={setSelected}
        top={null}
      />
    </Screen>
  );
}
