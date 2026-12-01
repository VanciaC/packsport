import { Image, Text, View } from 'react-native';

import { initials } from './initials';

/**
 * A round avatar ringed in the brand colour: the player's photo (US-03, #92) when they have
 * one, their initials otherwise. `photoUri` is a full URL; the API gives a path, which
 * `apiUrl` (shared/config) turns into one. `ring`: `on-highlight` on the yellow card, where
 * the brand colour would not stand out; `surface` for faces overlapping in a row. Initials
 * grow with the avatar.
 */
export function Avatar({
  name,
  photoUri,
  size = 40,
  ring = 'brand',
}: {
  name: string;
  photoUri?: string | null;
  size?: number;
  ring?: 'brand' | 'on-highlight' | 'surface';
}) {
  return (
    <View
      accessibilityLabel={name}
      style={{ width: size, height: size }}
      className={`items-center justify-center overflow-hidden rounded-full bg-raised ${RING[ring]}`}
    >
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          accessibilityIgnoresInvertColors
          style={{ width: size, height: size }}
        />
      ) : (
        <Text
          style={{ fontSize: Math.max(14, Math.round(size * 0.36)) }}
          className="font-body-bold text-ink"
        >
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

// Full class names, so Tailwind finds them in the source.
const RING = {
  brand: 'border-2 border-brand',
  'on-highlight': 'border-[3px] border-on-highlight',
  // Faces overlapping in a row: the ring in the panel's colour cuts each one from the next.
  surface: 'border-2 border-surface',
} as const;
