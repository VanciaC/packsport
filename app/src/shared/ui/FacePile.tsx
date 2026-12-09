import { useState } from 'react';
import { Text, View } from 'react-native';

import { Avatar } from './Avatar';
import { faceOverlap, fittingFaces } from './facePileFit';

export type Face = { id?: string; name: string; photoUri?: string | null };

/**
 * Faces overlapping like a team photo (#45): at most `max`, then "+3". The ring in the panel's
 * colour cuts each face from the next. `photoUri` is a full URL (`apiUrl` turns the API's path
 * into one).
 *
 * The pile takes the width its parent gives it and never draws past it: on a narrow phone it
 * shows fewer faces and a bigger "+n" instead of running over what is next to it. `align`
 * puts the faces at the start or the end of that width.
 */
export function FacePile({
  faces,
  max = 5,
  size = 30,
  align = 'start',
}: {
  faces: readonly Face[];
  max?: number;
  size?: number;
  align?: 'start' | 'end';
}) {
  const [width, setWidth] = useState<number>();
  const shown = faces.slice(0, fittingFaces(faces.length, max, size, width));
  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      className={`min-w-0 flex-row items-center self-stretch overflow-hidden ${align === 'end' ? 'justify-end' : ''}`}
    >
      {shown.map((face, index) => (
        <View
          key={face.id ?? `${face.name}-${index}`}
          style={{ marginLeft: index === 0 ? 0 : -faceOverlap(size) }}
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
