import { useFriends } from '@/features/friend';
import { useFrameColours } from '@/features/rating';
import { DEFAULT_SPORT } from '@/shared/config';

/** The colour of each friend's frame, to ring their photo in the list (#331). */
export function useFriendRings() {
  const friends = useFriends().data?.friends ?? [];
  return useFrameColours(
    friends.flatMap(({ playerId }) => (playerId ? [playerId] : [])),
    DEFAULT_SPORT,
  );
}
