import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useSport } from '@/features/sport';
import { useTheme, type ColorToken } from '@/shared/theme';

import { formatRating } from '../model/cardDisplay';
import { shortDate, type HistoryPeriod } from '../model/cardPeriod';
import { categoryLabel } from '../model/categoryLabel';
import {
  progressChange,
  progressPoints,
  progressText,
  toggleMetric,
  type ProgressEntry,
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
 * The ratings match after match (US-31), shared by "Ma progression" on the home page and the top
 * of the card history (US-18), so both read the same: the leading line's value and its change
 * over the period, the chart, then the legend. The legend is the control: tap a category to add
 * its line next to the overall rating, tap it again to take it away, the overall rating too: the
 * chart may show no line at all, its frame and dates stay. Each entry gives its value at the
 * match picked. Tap the chart to pick a match; the latest one by default, and again when
 * the period changes. Locked matches (RG-04) are left out and a value under 3 raters is skipped.
 */
export function ProgressView({
  sportCode,
  period,
  entries,
}: {
  sportCode: string;
  period: HistoryPeriod;
  entries: readonly ProgressEntry[];
}) {
  const { colors } = useTheme();
  const sport = useSport(sportCode);
  const [selection, setSelection] = useState<ProgressSelection>({
    visible: ['OVERALL'],
    focus: 'OVERALL',
  });
  // The match picked belongs to the period it was picked in: another period starts on the latest.
  const [picked, setPicked] = useState<{ period: HistoryPeriod; index: number } | null>(null);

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
  // With no line shown, the matches with any value keep the frame and the dates in place.
  const shownCodes =
    selection.visible.length > 0 ? selection.visible : metrics.map((metric) => metric.code);
  const points = progressPoints(
    entries,
    metrics.map((metric) => metric.code),
  ).filter((point) => shownCodes.some((metric) => point.values[metric] != null));
  const last = points.length - 1;
  const index = picked?.period === period ? picked.index : null;
  const selected = index === null || index > last ? last : index;
  const point = points[selected];
  const focus = metrics.find((metric) => metric.code === selection.focus) ?? null;
  const focusSeries = focus
    ? points
        .map((match) => match.values[focus.code])
        .filter((value): value is number => value != null)
    : [];
  const change = focus ? progressChange(focusSeries) : null;
  const tone =
    change === null || change === 0
      ? 'text-ink-muted'
      : change > 0
        ? 'text-success'
        : 'text-danger';

  if (points.length === 0) {
    return (
      <Text className="font-body text-sm text-ink-muted">
        Pas encore de note sur cette période. Joue, note tes coéquipiers : ta courbe se dessinera
        ici.
      </Text>
    );
  }

  return (
    <View className="gap-3">
      {focus ? (
        <View className="flex-row flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: focus.color }} />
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
      ) : (
        <Text className="font-body text-sm text-ink-muted">
          Aucune courbe affichée. Touche une note ci-dessous pour la voir.
        </Text>
      )}

      <View
        accessible
        accessibilityLabel={
          focus
            ? `${focus.name} : ${points
                .map(
                  (match) =>
                    `${shortDate(match.playedAt)} ${formatRating(match.values[focus.code])}`,
                )
                .join(', ')}`
            : 'Aucune courbe affichée'
        }
      >
        <ProgressChart
          points={points}
          series={selection.visible.map((code) => ({
            key: code,
            color: metrics.find((metric) => metric.code === code)?.color ?? colors.brand,
            focused: code === selection.focus,
          }))}
          selected={selected}
          onSelect={(next) => setPicked({ period, index: next })}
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
              style={on ? { borderColor: metric.color, borderWidth: leading ? 2 : 1 } : undefined}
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
  );
}
