import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Avatar, PlayerLink } from '@/shared/ui';

/**
 * One player in a list of friends, members or invited players (#86): the photo, the name, a line
 * under it (the handle, or a status), and the actions on the right. With `profileId`, the photo
 * and the name open that player's profile (US-61).
 */
export function PersonRow({
  name,
  detail,
  photoUrl,
  profileId,
  children,
}: {
  name: string;
  /** The handle, or "Invité · en attente"; nothing when null. */
  detail?: string | null;
  photoUrl?: string | null;
  /** The player whose profile the row opens; none for a guest, who has no profile. */
  profileId?: string | null;
  /** The buttons, on the right. */
  children?: ReactNode;
}) {
  return (
    <View className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2">
      <PlayerLink
        playerId={profileId}
        name={name}
        className="min-w-0 flex-1 flex-row items-center gap-3"
      >
        <View className="min-w-0 flex-1 flex-row items-center gap-3">
          <Avatar name={name || '?'} photoUri={apiUrl(photoUrl)} size={38} />
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
              {name}
            </Text>
            {detail ? (
              <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                {detail}
              </Text>
            ) : null}
          </View>
        </View>
      </PlayerLink>
      {children ? <View className="flex-row items-center gap-2">{children}</View> : null}
    </View>
  );
}
