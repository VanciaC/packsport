import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon } from '@/shared/ui';

import { useMe } from '../api/useMe';
import { LogoutButton } from './LogoutButton';

/**
 * The player at the bottom of the sidebar (#146): photo, name and handle open "Mon profil",
 * highlighted while it is open, like a tab. The logout sits apart, under it, and asks before
 * acting (#148): the two never share a row, so a slip can't log the player out.
 */
export function SideNavProfile({ active = false }: { active?: boolean }) {
  const { colors } = useTheme();
  const me = useMe();
  const name = me.data?.displayName ?? '';

  return (
    <View className="gap-3">
      <View
        className={`flex-row items-center gap-2 rounded-2xl border p-2 ${
          active ? 'border-brand bg-raised' : 'border-line bg-canvas'
        }`}
      >
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`Mon profil, ${name}`}
          onPress={() => router.push('/profile')}
          className="min-w-0 flex-1 flex-row items-center gap-3 rounded-xl p-1 active:bg-raised"
        >
          <Avatar name={name || '?'} photoUri={apiUrl(me.data?.photoUrl)} size={44} />
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="font-display-bold text-lg uppercase leading-5 text-ink"
            >
              {name || '…'}
            </Text>
            {me.data?.handle ? (
              <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                @{me.data.handle}
              </Text>
            ) : null}
          </View>
          {/* A chevron: the block opens a page, it is not a button that acts. */}
          <Icon name="chevron-right" color={colors['ink-muted']} size={18} />
        </Pressable>
      </View>
      <LogoutButton size="sm" />
    </View>
  );
}
