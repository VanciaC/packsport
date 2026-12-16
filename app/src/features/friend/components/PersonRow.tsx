import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { Avatar, PlayerLink } from '@/shared/ui';

/** The photo's size. */
const AVATAR = 38;

/** The least room kept for the photo and the name before the buttons go under them. */
const IDENTITY_MIN = 130;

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
  ringColor,
  profileId,
  onPress,
  pressLabel,
  children,
}: {
  name: string;
  /** The handle, or "Invité · en attente"; nothing when null. */
  detail?: string | null;
  photoUrl?: string | null;
  /** The photo's ring in another colour than the brand's: the player's frame (#331). */
  ringColor?: string;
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
      <Avatar name={name || '?'} photoUri={apiUrl(photoUrl)} size={AVATAR} ringColor={ringColor} />
      <View className="min-w-0 flex-1">
        {/* A long name (up to 60 characters) goes on a second line rather than being cut. */}
        <Text numberOfLines={2} className="font-body-semibold text-sm leading-5 text-ink">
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
  return (
    // #289: one line, the buttons on the right of the name whenever they fit; when they don't
    // (a narrow phone, several buttons), they wrap under it, still on the right.
    <View className="flex-row flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-canvas px-3 py-2">
      <View style={{ flexBasis: IDENTITY_MIN, flexGrow: 1 }} className="min-w-0">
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
      {children ? <View className="ml-auto flex-row items-center gap-2">{children}</View> : null}
    </View>
  );
}
