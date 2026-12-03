import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { MatchCard, useMyMatches } from '@/features/match';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  EqualGrid,
  Notice,
  Screen,
  Segmented,
  Title,
  useWideLayout,
} from '@/shared/ui';

import { useCardHistory } from '../api/useCardHistory';
import { CardRatingFooter } from '../components/CardRatingFooter';
import { HistoryRowItem } from '../components/HistoryRowItem';
import { HistorySummary } from '../components/HistorySummary';
import { historyRow, historySummary, ratingChanges } from '../model/cardHistory';
import { HISTORY_PERIODS, type HistoryPeriod } from '../model/cardPeriod';

/**
 * The card history (US-18): every match the player was rated in over the period, latest first.
 * On top, the period (matches, average and best rating, then the same progress chart as on the
 * home page);
 * then each match as the same card as in "Mes matchs" and "Noter", its card rating in the footer
 * with the change against the match before. Tapping one opens its card; a locked one (RG-04)
 * leads to "Noter". Opened from "Ma carte", on the period it showed (`?period=`).
 */
export function CardHistoryScreen() {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const params = useLocalSearchParams<{ period?: string }>();
  const [period, setPeriod] = useState<HistoryPeriod>(asHistoryPeriod(params.period));
  const history = useCardHistory(DEFAULT_SPORT, period);
  // The match cards need the sides and faces, which "Mes matchs" already loads.
  const myMatches = useMyMatches();
  const entries = history.data?.matches ?? [];
  const changes = ratingChanges(entries);

  return (
    <Screen insideTabs>
      <View className="flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <BackButton label="Retour à ma carte" onPress={() => router.navigate('/card')} />
          <View className="min-w-0 flex-1">
            <Title subtitle="Tes cartes de match, de la plus récente à la plus ancienne">
              Historique
            </Title>
          </View>
        </View>
        <MyAvatarLink />
      </View>
      <Segmented options={HISTORY_PERIODS} value={period} onChange={setPeriod} label="Période" />

      {history.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de l’historique" />
      ) : history.isError || !history.data ? (
        <Notice tone="error" message="L’historique n’a pas pu être chargé. Réessaie plus tard." />
      ) : entries.length === 0 ? (
        <Notice
          tone="info"
          message="Aucun match noté sur cette période pour l’instant. Joue, note tes coéquipiers : tes cartes de match arriveront ici."
        />
      ) : (
        <>
          <HistorySummary
            summary={historySummary(entries)}
            sportCode={DEFAULT_SPORT}
            period={period}
            entries={entries}
          />
          <EqualGrid columns={wide ? 2 : 1}>
            {entries.map((entry, index) => {
              const row = historyRow(entry);
              const open = () =>
                row.locked
                  ? router.navigate('/rate')
                  : router.navigate({ pathname: '/match-card', params: { matchId: row.matchId } });
              const match = myMatches.data?.find((mine) => mine.id === row.matchId);
              // Should "Mes matchs" not have it (still loading, or failed), the plain row.
              return match ? (
                <MatchCard
                  key={row.matchId}
                  match={match}
                  onPress={open}
                  footer={
                    <CardRatingFooter
                      rating={row.rating}
                      change={changes[index] ?? null}
                      locked={row.locked}
                    />
                  }
                />
              ) : (
                <HistoryRowItem key={row.matchId} row={row} onPress={open} />
              );
            })}
          </EqualGrid>
        </>
      )}
    </Screen>
  );
}

function asHistoryPeriod(value: string | undefined): HistoryPeriod {
  return HISTORY_PERIODS.some((option) => option.value === value)
    ? (value as HistoryPeriod)
    : 'ALL_TIME';
}
