import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Icon, NewBadge } from '@/shared/ui';

import { useMyBadges } from '../api/useBadges';
import { newBadges } from '../model/badges';

/**
 * The way to "Mes badges" (#56) from my card, a row like "Historique des cartes": how many I
 * unlocked, and the beating "NEW" sticker while some are new.
 */
export function BadgesLink() {
  const { colors } = useTheme();
  const badges = useMyBadges(DEFAULT_SPORT).data;
  const unlocked = badges?.filter((badge) => badge.level > 0).length ?? 0;
  const summary = badges
    ? `${unlocked} débloqué${unlocked > 1 ? 's' : ''} sur ${badges.length}`
    : '';
  const fresh = badges ? newBadges(badges).length > 0 : false;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Mes badges${summary ? `, ${summary}` : ''}${fresh ? ', nouveaux badges' : ''}`}
      onPress={() => router.navigate('/badges')}
      className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface p-3 active:border-brand active:bg-raised"
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-raised">
        <Icon name="trophy" color={colors.brand} size={22} />
      </View>
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          <Text className="font-display-bold text-base uppercase text-ink">Mes badges</Text>
          {fresh ? <NewBadge /> : null}
        </View>
        <Text numberOfLines={1} className="font-body text-sm text-ink-muted">
          {summary}
        </Text>
      </View>
      <Icon name="chevron-right" color={colors['ink-muted']} size={20} />
    </Pressable>
  );
}
