import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Avatar, PlayerLink, useWideLayout } from '@/shared/ui';

/** The photo's size; on a phone the buttons start after it, under the name. */
const AVATAR = 38;

/**
 * One player in a list of friends, members or invited players (#86): the photo, the name, a line
 * under it (the handle, or a status), and the actions on the right. With `profileId`, the photo
 * and the name open that player's profile (US-61). Without a profile (a guest), `onPress` gives
 * them an action instead, also on a long press, as a phone user expects (the guest's link, US-52).
 */
export function PersonRow({
  name,
  detail,
  photoUrl,
  profileId,
  onPress,
  pressLabel,
  children,
}: {
  name: string;
  /** The handle, or "Invité · en attente"; nothing when null. */
  detail?: string | null;
  photoUrl?: string | null;
  /** The player whose profile the row opens; none for a guest, who has no profile. */
  profileId?: string | null;
  /** What tapping or long-pressing the photo and the name does, when there is no profile to open. */
  onPress?: () => void;
  /** For screen readers, with `onPress`: "Lien de récupération de Tonton". */
  pressLabel?: string;
  /** The buttons, on the right. */
  children?: ReactNode;
}) {
  const identity = (
    <View className="min-w-0 flex-1 flex-row items-center gap-3">
      <Avatar name={name || '?'} photoUri={apiUrl(photoUrl)} size={AVATAR} />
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
  );
  const wide = useWideLayout();
  return (
    // On a wide window the buttons sit on the right; on a phone under the name, from its left
    // edge, so the name keeps the whole width.
    <View className="gap-2 rounded-xl border border-line bg-canvas px-3 py-2">
      <View className="flex-row items-center gap-3">
        <View className="min-w-0 flex-1">
          {!profileId && onPress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={pressLabel ?? name}
              onPress={onPress}
              onLongPress={onPress}
              delayLongPress={350}
              className="min-w-0 flex-1 active:opacity-70"
            >
              {identity}
            </Pressable>
          ) : (
            <PlayerLink
              playerId={profileId}
              name={name}
              className="min-w-0 flex-1 flex-row items-center gap-3"
            >
              {identity}
            </PlayerLink>
          )}
        </View>
        {children && wide ? <View className="flex-row items-center gap-2">{children}</View> : null}
      </View>
      {children && !wide ? (
        <View
          style={{ paddingLeft: AVATAR + 12 }}
          className="flex-row flex-wrap items-center gap-2"
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}
