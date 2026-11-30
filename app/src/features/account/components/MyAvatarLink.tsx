import { Link } from 'expo-router';
import { Pressable } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Avatar } from '@/shared/ui';

import { useMe } from '../api/useMe';

/**
 * The logged-in player's avatar in a screen header, which opens "Mon profil" (#20) to change
 * the photo. Nothing until the player is loaded.
 */
export function MyAvatarLink() {
  const me = useMe();
  const name = me.data?.displayName ?? '';
  if (!name) return null;
  return (
    <Link href="/profile" asChild>
      <Pressable accessibilityRole="link" accessibilityLabel="Mon profil" hitSlop={8}>
        <Avatar name={name} photoUri={apiUrl(me.data?.photoUrl)} />
      </Pressable>
    </Link>
  );
}
