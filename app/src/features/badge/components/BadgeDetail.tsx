import { Modal, Pressable, Text, View } from 'react-native';

import { ThemeScope } from '@/shared/theme';
import { Button } from '@/shared/ui';

import {
  FAMILY_LABELS,
  levelText,
  progressRatio,
  progressText,
  LEVEL_TIERS,
  rarityText,
  TIER_LABELS,
  type Badge,
} from '../model/badges';
import { BadgeEmblem } from './BadgeEmblem';
import { TIER_FILL } from './tierColors';

/**
 * A badge up close (#56), opened from its tile: the emblem large, its family and level, what the
 * next level takes and how far along I am, the six levels of a badge with levels (the ones
 * reached lit), and the title it lets me show on my card.
 */
export function BadgeDetail({ badge, onClose }: { badge: Badge; onClose: () => void }) {
  const unlocked = badge.level > 0;
  const ratio = progressRatio(badge);
  const progress = progressText(badge);
  const top = unlocked && badge.next === null;
  const rarity = rarityText(badge);
  const hiddenSecret = badge.secret && !unlocked;
  const goal = hiddenSecret
    ? badge.goal
    : top && badge.levels > 1
      ? 'Niveau maximum atteint : Légende.'
      : unlocked && badge.levels > 1
        ? `Niveau suivant : ${badge.goal}`
        : badge.goal;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
      <ThemeScope>
        <View className="flex-1 items-center justify-center p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            onPress={onClose}
            className="absolute inset-0 bg-canvas/80"
          />
          <View className="w-full max-w-sm items-center gap-3 rounded-3xl border-2 border-line bg-surface p-6">
            <BadgeEmblem badge={badge} size={112} />
            <View className="items-center gap-1">
              <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
                {FAMILY_LABELS[badge.family]}
              </Text>
              <Text
                accessibilityRole="header"
                className="text-center font-display-bold text-3xl uppercase leading-8 text-ink"
              >
                {badge.title}
              </Text>
              <Text className="font-body-semibold text-sm text-ink-muted">{levelText(badge)}</Text>
              {rarity ? (
                // How rare it is (#316).
                <Text className="text-center font-body-semibold text-sm text-brand">{rarity}</Text>
              ) : null}
            </View>

            {badge.levels > 1 && !hiddenSecret ? (
              <View accessible accessibilityLabel={levelText(badge)} className="flex-row gap-1.5">
                {LEVEL_TIERS.map((tier, index) => (
                  <View key={tier} className="items-center gap-1">
                    <View
                      className={`h-2 w-9 rounded-full ${index < badge.level ? TIER_FILL[tier] : 'bg-raised'}`}
                    />
                    <Text
                      className={`font-body-semibold text-[10px] ${
                        index < badge.level ? 'text-ink' : 'text-ink-muted'
                      }`}
                    >
                      {TIER_LABELS[tier]}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {badge.reason && badge.comment ? (
              // What the ceremony said when it was unlocked (#315), to read again.
              <View className="w-full gap-1 rounded-2xl bg-raised px-4 py-3">
                <Text className="text-center font-body-semibold text-sm leading-5 text-ink">
                  {badge.reason}
                </Text>
                <Text className="text-center font-body text-sm leading-5 text-ink-muted">
                  {badge.comment}
                </Text>
              </View>
            ) : null}

            {/* A badge with one level, once unlocked, has nothing left to aim for. */}
            {badge.reason && badge.levels === 1 ? null : (
              <Text className="text-center font-body text-base leading-6 text-ink">{goal}</Text>
            )}

            {ratio !== null ? (
              <View className="w-full gap-1.5">
                <View className="h-2 w-full overflow-hidden rounded-full bg-raised">
                  <View
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${ratio * 100}%` }}
                  />
                </View>
                <Text className="text-center font-body-semibold text-sm text-ink-muted">
                  {progress}
                </Text>
              </View>
            ) : null}

            {badge.atout ? (
              <Text className="text-center font-body text-sm leading-5 text-ink-muted">
                {unlocked
                  ? `Tu peux afficher le titre « ${badge.title} » sur ta carte, dans Réglages.`
                  : `Débloque-le pour afficher le titre « ${badge.title} » sur ta carte.`}
              </Text>
            ) : null}
            {badge.unlockedAt ? (
              <Text className="font-body text-xs text-ink-muted">
                {badge.levels > 1 ? 'Dernier niveau obtenu' : 'Obtenu'} le{' '}
                {new Date(badge.unlockedAt).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>
            ) : null}
            <Button label="Fermer" variant="secondary" size="sm" onPress={onClose} />
          </View>
        </View>
      </ThemeScope>
    </Modal>
  );
}
