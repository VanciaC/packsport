import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { zoomFrom } from './zoomOrigin';

/**
 * Opens a player's profile (US-61) when its content is tapped: a photo and a name, in a list of
 * friends, a team or a match. Without `playerId` (a guest has no profile), the content alone.
 */
export function PlayerLink({
  playerId,
  name,
  children,
  className,
}: {
  playerId?: string | null;
  /** For screen readers: "Voir le profil de Zizou". */
  name: string;
  children: ReactNode;
  className?: string;
}) {
  if (!playerId) return <>{children}</>;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Voir le profil de ${name}`}
      onPress={(event) => {
        zoomFrom(event);
        router.push({ pathname: '/players/[id]', params: { id: playerId } });
      }}
      className={`active:opacity-70 ${className ?? ''}`}
    >
      {children}
    </Pressable>
  );
}
