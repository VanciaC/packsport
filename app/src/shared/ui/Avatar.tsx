import { Text, View } from 'react-native';

import { initials } from './initials';

/**
 * A round avatar with the player's initials, ringed in the brand colour. Profile photos come
 * with US-03 (#20); the initials stay as the fallback.
 */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View
      accessibilityLabel={name}
      style={{ width: size, height: size }}
      className="items-center justify-center rounded-full border-2 border-brand bg-raised"
    >
      <Text className="font-body-bold text-sm text-ink">{initials(name)}</Text>
    </View>
  );
}
