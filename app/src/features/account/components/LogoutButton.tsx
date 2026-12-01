import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/shared/ui';

import { useAuth } from '../api/AuthProvider';

/** How long the confirmation waits before going back to the plain button, in ms. */
const CONFIRM_MS = 5000;

/**
 * "Se déconnecter", in red, asking before it acts (#148): a slip of the finger or the mouse
 * must not end the session. The first tap turns it into "Se déconnecter ?" with "Oui" and
 * "Non"; without an answer it goes back after a few seconds. React Native's Alert does nothing
 * on the web, so the question is asked in place.
 */
export function LogoutButton({ size = 'md' }: { size?: 'md' | 'sm' }) {
  const { signOut } = useAuth();
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => setAsking(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [asking]);

  if (!asking) {
    return (
      <Button
        label="Se déconnecter"
        icon="logout"
        variant="danger"
        size={size}
        onPress={() => setAsking(true)}
      />
    );
  }
  return (
    <View accessibilityRole="alert" className="gap-2">
      <Text className="font-body-semibold text-sm text-danger">Se déconnecter ?</Text>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button
            label="Oui"
            variant="danger"
            size="sm"
            loading={leaving}
            onPress={async () => {
              setLeaving(true);
              await signOut();
            }}
          />
        </View>
        <View className="flex-1">
          <Button label="Non" variant="secondary" size="sm" onPress={() => setAsking(false)} />
        </View>
      </View>
    </View>
  );
}
