import { Image, Text, View } from 'react-native';

import { initials } from './initials';

/**
 * A round avatar ringed in the brand colour: the player's photo (US-03, #92) when they have
 * one, their initials otherwise. `photoUri` is a full URL; the API gives a path, which
 * `apiUrl` (shared/config) turns into one.
 */
export function Avatar({
  name,
  photoUri,
  size = 40,
}: {
  name: string;
  photoUri?: string | null;
  size?: number;
}) {
  return (
    <View
      accessibilityLabel={name}
      style={{ width: size, height: size }}
      className="items-center justify-center overflow-hidden rounded-full border-2 border-brand bg-raised"
    >
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          accessibilityIgnoresInvertColors
          style={{ width: size, height: size }}
        />
      ) : (
        <Text className="font-body-bold text-sm text-ink">{initials(name)}</Text>
      )}
    </View>
  );
}
