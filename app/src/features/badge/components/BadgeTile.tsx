import { Text, View } from 'react-native';

import { levelText, progressRatio, progressText, type Badge } from '../model/badges';
import { BadgeMedal } from './BadgeMedal';

/**
 * One badge of my showcase (#56): its medal, name, level, what the next level takes, and how
 * far along I am. "Nouveau" on a badge unlocked since my last visit.
 */
export function BadgeTile({ badge, fresh }: { badge: Badge; fresh: boolean }) {
  const unlocked = badge.level > 0;
  const ratio = progressRatio(badge);
  const progress = progressText(badge);
  const topLevel = unlocked && badge.next === null;
  return (
    <View
      accessible
      accessibilityLabel={`${badge.title}, ${levelText(badge)}${progress ? `, ${progress}` : ''}`}
      className={`flex-row gap-3 rounded-2xl border p-3 ${
        fresh
          ? 'border-brand bg-raised'
          : unlocked
            ? 'border-line bg-canvas'
            : 'border-line bg-surface'
      }`}
    >
      <BadgeMedal badge={badge} />
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
          <Text
            className={`font-display-bold text-base uppercase leading-5 ${
              unlocked ? 'text-ink' : 'text-ink-muted'
            }`}
          >
            {badge.title}
          </Text>
          {fresh ? (
            <Text className="rounded-full bg-highlight px-2 font-body-bold text-[10px] uppercase leading-5 tracking-wider text-on-highlight">
              Nouveau
            </Text>
          ) : null}
        </View>
        <Text className="font-body-semibold text-xs text-ink-muted">{levelText(badge)}</Text>
        {topLevel && badge.levels > 1 ? (
          <Text className="font-body text-xs leading-4 text-ink-muted">
            Niveau maximum atteint.
          </Text>
        ) : unlocked && badge.levels <= 1 ? (
          <Text className="font-body text-xs leading-4 text-ink-muted">{badge.goal}</Text>
        ) : (
          <Text className="font-body text-xs leading-4 text-ink">
            {unlocked ? 'Niveau suivant : ' : ''}
            {badge.goal}
          </Text>
        )}
        {ratio !== null ? (
          <View className="flex-row items-center gap-2">
            <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
              <View className="h-full rounded-full bg-brand" style={{ width: `${ratio * 100}%` }} />
            </View>
            <Text className="font-body-semibold text-[11px] text-ink-muted">{progress}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
