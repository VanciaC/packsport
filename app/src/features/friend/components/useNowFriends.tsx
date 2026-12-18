import { apiUrl } from '@/shared/config';
import { Avatar, useAnnounce } from '@/shared/ui';

import type { Friend } from '../api/useFriends';
import { nowFriendsText } from '../model/friends';

/**
 * #357: opens "Nouvel ami !" when two players just became friends, with their photo and a button
 * to their profile. Given to useAddFriend.
 */
export function useNowFriends(): (friend: Friend) => void {
  const announce = useAnnounce();
  return (friend) => {
    const { title, message } = nowFriendsText(friend.displayName, friend.sex);
    announce({
      title,
      message,
      picture: (
        <Avatar name={friend.displayName ?? '?'} photoUri={apiUrl(friend.photoUrl)} size={72} />
      ),
      actionLabel: 'Voir son profil',
      href: { pathname: '/player', params: { id: friend.playerId ?? '' } },
    });
  };
}
