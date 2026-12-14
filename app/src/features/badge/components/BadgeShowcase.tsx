import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { DEFAULT_SPORT } from '@/shared/config';
import { Button, Panel } from '@/shared/ui';

import { usePlayerBadges } from '../api/useBadges';
import { levelText } from '../model/badges';
import { BadgeEmblem } from './BadgeEmblem';

/**
 * A player's showcase on their profile (US-35, #56): the badges they unlocked, progression first.
 * On my own profile, a link to all of them. Nothing for a guest.
 */
export function BadgeShowcase({ playerId, mine }: { playerId: string; mine: boolean }) {
  const badges = usePlayerBadges(playerId, DEFAULT_SPORT);
  const list = badges.data;
  if (!list) return null;
  return (
    <Panel
      title="Badges"
      hint={list.length > 0 ? `${list.length} débloqué${list.length > 1 ? 's' : ''}` : undefined}
      action={
        mine ? (
          <Button
            label="Tous mes badges"
            variant="secondary"
            size="xs"
            onPress={() => router.push('/card?section=badges')}
          />
        ) : undefined
      }
    >
      {list.length === 0 ? (
        <Text className="font-body text-sm text-ink-muted">
          {mine
            ? 'Pas encore de badge : ils arrivent avec tes matchs validés.'
            : 'Pas encore de badge.'}
        </Text>
      ) : (
        <View className="flex-row flex-wrap gap-x-2 gap-y-4">
          {list.map((badge) => (
            <View
              key={badge.code ?? badge.title}
              accessible
              accessibilityLabel={`${badge.title}, ${levelText(badge)}`}
              className="w-24 items-center gap-1.5"
            >
              <BadgeEmblem badge={badge} size={52} />
              <Text className="text-center font-body-semibold text-xs leading-4 text-ink">
                {badge.title}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Panel>
  );
}
