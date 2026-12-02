import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { BackButton, Notice, Screen, Segmented, Title } from '@/shared/ui';

import { useCardHistory } from '../api/useCardHistory';
import { HistoryRowItem } from '../components/HistoryRowItem';
import { historyCount, historyRow } from '../model/cardHistory';
import { HISTORY_PERIODS, type HistoryPeriod } from '../model/cardPeriod';

/**
 * The card history (US-18): every match the player was rated in over the period, latest first,
 * each with its overall rating; tapping one opens its card. Opened from "Ma carte", on the
 * period it showed (`?period=`).
 */
export function CardHistoryScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ period?: string }>();
  const [period, setPeriod] = useState<HistoryPeriod>(asHistoryPeriod(params.period));
  const history = useCardHistory(DEFAULT_SPORT, period);
  const rows = (history.data?.matches ?? []).map(historyRow);

  return (
    <Screen insideTabs>
      <View className="flex-row items-center gap-3">
        <BackButton label="Retour à ma carte" onPress={() => router.navigate('/card')} />
        <Title>Historique</Title>
      </View>
      <Segmented options={HISTORY_PERIODS} value={period} onChange={setPeriod} label="Période" />

      {history.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de l’historique" />
      ) : history.isError || !history.data ? (
        <Notice tone="error" message="L’historique n’a pas pu être chargé. Réessaie plus tard." />
      ) : (
        <>
          <Text
            accessibilityRole="header"
            className="font-display-bold text-2xl uppercase text-ink"
          >
            {historyCount(rows.length, period)}
          </Text>
          {rows.length === 0 ? (
            <Notice tone="info" message="Aucun match noté sur cette période pour l’instant." />
          ) : (
            <View className="gap-2">
              {rows.map((row) => (
                <HistoryRowItem
                  key={row.matchId}
                  row={row}
                  onPress={() =>
                    row.locked
                      ? router.navigate('/rate')
                      : router.navigate({
                          pathname: '/match-card',
                          params: { matchId: row.matchId },
                        })
                  }
                />
              ))}
            </View>
          )}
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
