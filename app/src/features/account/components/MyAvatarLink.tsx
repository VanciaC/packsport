import { Link } from 'expo-router';
import { Pressable, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon, useWideLayout } from '@/shared/ui';

import { useMe } from '../api/useMe';

/**
 * The logged-in player's avatar in a screen header, which opens "Mon profil" (#20) to change
 * the photo and the settings. A small cog on its corner says so, even over a photo (#254).
 * Nothing until the player is loaded, and nothing on a wide window: the sidebar shows the player
 * at its bottom (#146).
 */
export function MyAvatarLink() {
  const { colors } = useTheme();
  const me = useMe();
  const wide = useWideLayout();
  const name = me.data?.displayName ?? '';
  if (!name || wide) return null;
  return (
    <Link href="/profile" asChild>
      <Pressable accessibilityRole="link" accessibilityLabel="Mon profil et réglages" hitSlop={8}>
        <Avatar name={name} photoUri={apiUrl(me.data?.photoUrl)} size={52} />
        <View className="absolute -bottom-1.5 -right-1.5 h-6 w-6 items-center justify-center rounded-full border-2 border-canvas bg-brand">
          <Icon name="settings" color={colors['on-brand']} size={15} strokeWidth={2.4} />
        </View>
      </Pressable>
    </Link>
  );
}
