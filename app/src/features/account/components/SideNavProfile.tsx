import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Icon } from '@/shared/ui';

import { useAuth } from '../api/AuthProvider';
import { useMe } from '../api/useMe';

/**
 * The player at the bottom of the sidebar (#146): photo, name and handle open "Mon profil";
 * the button next to them logs out. Highlighted while "Mon profil" is open, like a tab.
 */
export function SideNavProfile({ active = false }: { active?: boolean }) {
  const { colors } = useTheme();
  const me = useMe();
  const { signOut } = useAuth();
  const name = me.data?.displayName ?? '';

  return (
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
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Se déconnecter"
        onPress={signOut}
        hitSlop={6}
        className="h-10 w-10 items-center justify-center rounded-xl active:bg-danger-soft"
      >
        <Icon name="logout" color={colors['ink-muted']} size={20} />
      </Pressable>
    </View>
  );
}
