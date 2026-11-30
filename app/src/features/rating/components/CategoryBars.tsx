import { Pressable, Text, View } from 'react-native';

import { formatRating } from '../model/cardDisplay';
import type { RadarLine } from '../model/myCard';

/**
 * The radar's values as bars, next to the chart in the desktop layout (#123, RG-21): the
 * teammates' rating in brand colour, the player's own view in a thin `self` bar under it.
 * Each row selects its branch on the chart.
 */
export function CategoryBars({
  lines,
  showSelf,
  selected,
  onSelect,
}: {
  lines: readonly RadarLine[];
  showSelf: boolean;
  selected: number;
  onSelect: (index: number) => void;
}) {
  return (
    <View className="gap-3.5">
      <View className="flex-row gap-4">
        <Legend tone="bg-brand" label="Les autres joueurs" />
        {showSelf ? <Legend tone="bg-self" label="Ton ressenti" /> : null}
      </View>
      {lines.map((line, index) => (
        <Pressable
          key={line.code}
          accessibilityRole="button"
          accessibilityState={{ selected: index === selected }}
          accessibilityLabel={`${line.name} : ${
            line.shown ? `${formatRating(line.value)} sur 10` : 'pas encore assez de notes'
          }`}
          onPress={() => onSelect(index)}
          className={`rounded-xl px-2 py-1 ${index === selected ? 'bg-raised' : ''}`}
        >
          <View className="flex-row items-baseline justify-between">
            <Text
              className={`font-body-semibold text-sm ${line.shown ? 'text-ink' : 'text-ink-muted'}`}
            >
              {line.name}
            </Text>
            <Text
              className={`font-display text-[22px] ${line.shown ? 'text-brand' : 'text-ink-muted'}`}
            >
              {formatRating(line.value)}
            </Text>
          </View>
          <Bar value={line.value} height="h-2" tone="bg-brand" />
          {showSelf ? <Bar value={line.selfValue} height="h-1" tone="bg-self" /> : null}
        </Pressable>
      ))}
    </View>
  );
}

function Bar({ value, height, tone }: { value: number | null; height: string; tone: string }) {
  const percent = value === null ? 0 : Math.max(0, Math.min(100, value * 10));
  return (
    <View className={`mt-1 ${height} overflow-hidden rounded-full bg-canvas`}>
      <View className={`${height} rounded-full ${tone}`} style={{ width: `${percent}%` }} />
    </View>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`h-1.5 w-3.5 rounded-full ${tone}`} />
      <Text className="font-body text-xs text-ink-muted">{label}</Text>
    </View>
  );
}
