import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { MatchCard, useMyMatches } from '@/features/match';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { EqualGrid, focusParams, Notice, Segmented, useWideLayout } from '@/shared/ui';

import { useCardHistory } from '../api/useCardHistory';
import { CardRatingFooter } from '../components/CardRatingFooter';
import { HistoryRowItem } from '../components/HistoryRowItem';
import { HistorySummary } from '../components/HistorySummary';
import { historyRow, historySummary, ratingChanges } from '../model/cardHistory';
import { HISTORY_PERIODS, type HistoryPeriod } from '../model/cardPeriod';

/**
 * The card history (US-18): every match the player played over the period, latest first, rated
 * or not (#343): one without its rating yet says what it waits for and opens the match itself.
 * On top, the period (matches, average and best rating, then the same progress chart as on the
 * home page);
 * then each match as the same card as in "Mes matchs" and "Noter", its card rating in the footer
 * with the change against the match before. Tapping one opens its card; a locked one (RG-04)
 * leads to "Noter". "Historique", a section of "Mon Pack" (#56), opened on `period` (the card's).
 */
export function CardHistorySection({ period: initial }: { period?: string }) {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const [period, setPeriod] = useState<HistoryPeriod>(asHistoryPeriod(initial));
  const history = useCardHistory(DEFAULT_SPORT, period);
  // The match cards need the sides and faces, which "Mes matchs" already loads.
  const myMatches = useMyMatches();
  const entries = history.data?.matches ?? [];
  const changes = ratingChanges(entries);

  return (
    <>
      <Segmented options={HISTORY_PERIODS} value={period} onChange={setPeriod} label="Période" />

      {history.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de l’historique" />
      ) : history.isError || !history.data ? (
        <Notice tone="error" message="L’historique n’a pas pu être chargé. Réessaie plus tard." />
      ) : entries.length === 0 ? (
        <Notice
          tone="info"
          message="Aucun match joué sur cette période pour l’instant. Joue, note tes coéquipiers : tes cartes de match arriveront ici."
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
                  ? router.navigate({
                      pathname: '/rate',
                      params: { match: row.matchId, ...focusParams(undefined) },
                    })
                  : row.hasCard
                    ? router.navigate({ pathname: '/match-card', params: { matchId: row.matchId } })
                    : router.navigate({ pathname: '/match', params: { id: row.matchId } });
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
                      waiting={row.waiting}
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
    </>
  );
}

function asHistoryPeriod(value: string | undefined): HistoryPeriod {
  return HISTORY_PERIODS.some((option) => option.value === value)
    ? (value as HistoryPeriod)
    : 'ALL_TIME';
}
