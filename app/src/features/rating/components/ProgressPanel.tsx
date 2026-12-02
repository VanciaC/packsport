import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import { useTheme } from '@/shared/theme';
import { Panel, Segmented } from '@/shared/ui';

import { useCardHistory } from '../api/useCardHistory';
import { formatRating } from '../model/cardDisplay';
import { HISTORY_PERIODS, type HistoryPeriod } from '../model/cardPeriod';
import { categoryLabel } from '../model/categoryLabel';
import {
  progressChange,
  progressSeries,
  progressText,
  type ProgressMetric,
} from '../model/progress';
import { TrendLine } from './TrendLine';

/**
 * "Ma progression" on the home page (US-31): the overall rating match after match, or one
 * category picked instead, over 30 days, the season or every match. The latest value big, its
 * change over the period, then the line. Built from the card history (US-18); locked matches
 * (RG-04) and values hidden under 3 raters are left out.
 */
export function ProgressPanel({ sportCode }: { sportCode: string }) {
  const { colors } = useTheme();
  const [period, setPeriod] = useState<HistoryPeriod>('ALL_TIME');
  const [metric, setMetric] = useState<ProgressMetric>('OVERALL');
  const history = useCardHistory(sportCode, period);
  const sport = useSport(sportCode);

  const metrics = [
    { value: 'OVERALL', label: 'Global' },
    ...(sport.data?.ratingCategories ?? [])
      .filter((category) => category.inRadar && category.code)
      .map((category) => ({
        value: category.code!,
        label: categoryLabel(category.code, category.name).short,
      })),
  ];
  const name =
    metric === 'OVERALL'
      ? 'Note globale'
      : categoryLabel(
          metric,
          sport.data?.ratingCategories?.find((category) => category.code === metric)?.name,
        ).name;
  const series = progressSeries(history.data?.matches ?? [], metric);
  const change = progressChange(series);
  const latest = series.length > 0 ? series[series.length - 1]! : null;
  const tone =
    change === null || change === 0
      ? 'text-ink-muted'
      : change > 0
        ? 'text-success'
        : 'text-danger';

  return (
    <Panel title="Ma progression" hint="Ta note match après match">
      <Segmented options={HISTORY_PERIODS} value={period} onChange={setPeriod} label="Période" />
      <Segmented options={metrics} value={metric} onChange={setMetric} label="Note suivie" />
      {history.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de ta progression" />
      ) : series.length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          Pas encore de note sur cette période. Joue, note tes coéquipiers : ta courbe se dessinera
          ici.
        </Text>
      ) : (
        <View
          accessible
          accessibilityLabel={`${name} : ${series.map(formatRating).join(', ')}. ${progressText(change, period)}`}
          className="gap-2"
        >
          <View className="flex-row items-end justify-between gap-3">
            <View>
              <Text className="font-body-bold text-[10px] uppercase tracking-wider text-ink-muted">
                {name}
              </Text>
              <Text className="font-display text-5xl leading-[52px] text-ink">
                {formatRating(latest)}
              </Text>
            </View>
            <Text className={`mb-2 flex-1 text-right font-body-semibold text-sm ${tone}`}>
              {progressText(change, period)}
            </Text>
          </View>
          <TrendLine points={series} height={96} />
        </View>
      )}
    </Panel>
  );
}
