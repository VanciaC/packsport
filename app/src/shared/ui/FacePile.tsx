import { Text, View } from 'react-native';

import { Avatar } from './Avatar';

export type Face = { id?: string; name: string; photoUri?: string | null };

/**
 * Faces overlapping like a team photo (#45): at most `max`, then "+3". The ring in the panel's
 * colour cuts each face from the next. `photoUri` is a full URL (`apiUrl` turns the API's path
 * into one).
 */
export function FacePile({
  faces,
  max = 5,
  size = 30,
}: {
  faces: readonly Face[];
  max?: number;
  size?: number;
}) {
  const shown = faces.slice(0, max);
  return (
    <View className="flex-row items-center">
      {shown.map((face, index) => (
        <View
          key={face.id ?? `${face.name}-${index}`}
          style={{ marginLeft: index === 0 ? 0 : -Math.round(size / 3) }}
        >
          <Avatar name={face.name} photoUri={face.photoUri} size={size} ring="surface" />
        </View>
      ))}
      {faces.length > shown.length ? (
        <Text className="ml-1.5 font-body-bold text-xs text-ink-muted">
          +{faces.length - shown.length}
        </Text>
      ) : null}
    </View>
  );
}
