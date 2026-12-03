import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Button, Panel, Segmented } from '@/shared/ui';

import { useCardHistory } from '../api/useCardHistory';
import { HISTORY_PERIODS, type HistoryPeriod } from '../model/cardPeriod';
import { ProgressView } from './ProgressView';

/**
 * "Ma progression" on the home page (US-31): the ratings match after match over 30 days, the
 * season or every match, built from the card history (US-18). The chart and its legend are
 * `ProgressView`, the same as on top of the history.
 */
export function ProgressPanel({
  sportCode,
  historyHref,
}: {
  sportCode: string;
  historyHref?: Href;
}) {
  const { colors } = useTheme();
  const [period, setPeriod] = useState<HistoryPeriod>('ALL_TIME');
  const history = useCardHistory(sportCode, period);

  return (
    <Panel
      title="Ma progression"
      hint="Tes notes match après match"
      action={
        historyHref ? (
          <Button
            label="Historique"
            icon="arrow-right"
            variant="secondary"
            size="sm"
            onPress={() => router.push(historyHref)}
          />
        ) : undefined
      }
    >
      <Segmented options={HISTORY_PERIODS} value={period} onChange={setPeriod} label="Période" />
      {history.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de ta progression" />
      ) : (
        <ProgressView sportCode={sportCode} period={period} entries={history.data?.matches ?? []} />
      )}
    </Panel>
  );
}
