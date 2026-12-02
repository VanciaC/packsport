import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import { useTheme, type ColorToken } from '@/shared/theme';
import { Panel, Segmented } from '@/shared/ui';

import { useCardHistory } from '../api/useCardHistory';
import { formatRating } from '../model/cardDisplay';
import { HISTORY_PERIODS, shortDate, type HistoryPeriod } from '../model/cardPeriod';
import { categoryLabel } from '../model/categoryLabel';
import {
  progressChange,
  progressPoints,
  progressText,
  toggleMetric,
  type ProgressMetric,
  type ProgressSelection,
} from '../model/progress';
import { ProgressChart } from './ProgressChart';

/** The categories' line colours, in radar order; the overall rating takes the brand colour. */
const SERIES: ColorToken[] = [
  'series-1',
  'series-2',
  'series-3',
  'series-4',
  'series-5',
  'series-6',
];

/**
 * "Ma progression" on the home page (US-31): a chart of the ratings match after match, over 30
 * days, the season or every match, with the dates under it. The legend is the control: tap a
 * category to add its line (Technique, Frappe...) next to the overall rating, tap it again to
 * take it away; each entry gives its value at the match picked. The leading line's value is the
 * big one, with its change over the period. Tap the chart to pick a match; the latest one by
 * default. Built from the card history (US-18); locked matches (RG-04) are left out and a value
 * under 3 raters is skipped.
 */
export function ProgressPanel({ sportCode }: { sportCode: string }) {
  const { colors } = useTheme();
  const [period, setPeriod] = useState<HistoryPeriod>('ALL_TIME');
  const [selection, setSelection] = useState<ProgressSelection>({
    visible: ['OVERALL'],
    focus: 'OVERALL',
  });
  const [picked, setPicked] = useState<number | null>(null);
  const history = useCardHistory(sportCode, period);
  const sport = useSport(sportCode);

  const metrics = [
    {
      code: 'OVERALL' as ProgressMetric,
      name: 'Note globale',
      short: 'Global',
      color: colors.brand,
    },
    ...(sport.data?.ratingCategories ?? [])
      .filter((category) => category.inRadar && category.code)
      .map((category, index) => ({
        code: category.code as ProgressMetric,
        ...categoryLabel(category.code, category.name),
        color: colors[SERIES[index % SERIES.length]!],
      })),
  ];
  const points = progressPoints(
    history.data?.matches ?? [],
    metrics.map((metric) => metric.code),
  ).filter((point) => selection.visible.some((metric) => point.values[metric] != null));
  const last = points.length - 1;
  const selected = picked === null || picked > last ? last : picked;
  const point = points[selected];
  const focus = metrics.find((metric) => metric.code === selection.focus) ?? metrics[0]!;
  const focusSeries = points
    .map((match) => match.values[focus.code])
    .filter((value): value is number => value != null);
  const change = progressChange(focusSeries);
  const tone =
    change === null || change === 0
      ? 'text-ink-muted'
      : change > 0
        ? 'text-success'
        : 'text-danger';

  const choosePeriod = (next: HistoryPeriod) => {
    setPeriod(next);
    setPicked(null);
  };

  return (
    <Panel title="Ma progression" hint="Tes notes match après match">
      <Segmented options={HISTORY_PERIODS} value={period} onChange={choosePeriod} label="Période" />
      {history.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de ta progression" />
      ) : points.length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          Pas encore de note sur cette période. Joue, note tes coéquipiers : ta courbe se dessinera
          ici.
        </Text>
      ) : (
        <View className="gap-3">
          <View className="flex-row flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <View>
              <View className="flex-row items-center gap-1.5">
                <View
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: focus.color }}
                />
                <Text className="font-body-bold text-[10px] uppercase tracking-wider text-ink-muted">
                  {focus.name} · {selected === last ? 'dernier match' : shortDate(point!.playedAt)}
                </Text>
              </View>
              <Text className="font-display text-5xl leading-[52px] text-ink">
                {formatRating(point?.values[focus.code])}
              </Text>
            </View>
            <Text className={`mb-2 font-body-semibold text-sm ${tone}`}>
              {progressText(change, period)}
            </Text>
          </View>

          <View
            accessible
            accessibilityLabel={`${focus.name} : ${points
              .map(
                (match) => `${shortDate(match.playedAt)} ${formatRating(match.values[focus.code])}`,
              )
              .join(', ')}`}
          >
            <ProgressChart
              points={points}
              series={selection.visible.map((code) => ({
                key: code,
                color: metrics.find((metric) => metric.code === code)?.color ?? colors.brand,
                focused: code === selection.focus,
              }))}
              selected={selected}
              onSelect={setPicked}
            />
          </View>

          {/* The legend, and the values at the match picked: tap to show or hide a line. */}
          <View className="flex-row flex-wrap gap-2" accessibilityLabel="Notes affichées">
            {metrics.map((metric) => {
              const on = selection.visible.includes(metric.code);
              const leading = metric.code === selection.focus;
              return (
                <Pressable
                  key={metric.code}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${metric.name} ${formatRating(point?.values[metric.code])}`}
                  onPress={() => setSelection(toggleMetric(selection, metric.code))}
                  className={`flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 ${
                    on ? 'bg-raised' : 'border-line bg-surface'
                  }`}
                  style={
                    on ? { borderColor: metric.color, borderWidth: leading ? 2 : 1 } : undefined
                  }
                >
                  <View
                    className="h-2.5 w-2.5 rounded-full"
                    style={
                      on
                        ? { backgroundColor: metric.color }
                        : { borderWidth: 1.5, borderColor: metric.color }
                    }
                  />
                  <Text
                    className={`font-body-bold text-xs uppercase ${on ? 'text-ink' : 'text-ink-muted'}`}
                  >
                    {metric.short}
                  </Text>
                  {on ? (
                    <Text className="font-body-semibold text-xs text-ink">
                      {formatRating(point?.values[metric.code])}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </Panel>
  );
}
