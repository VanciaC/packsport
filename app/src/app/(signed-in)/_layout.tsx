import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/features/account';

/**
 * Screens for logged-in players: the "(signed-in)" folder groups them without adding to the URL.
 * Like a Laravel route group behind the `auth` middleware.
 */
export default function SignedInLayout() {
  const { status } = useAuth();
  if (status === 'loading') {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#1F7A4D" accessibilityLabel="Chargement" />
      </View>
    );
  }
  if (status === 'signedOut') {
    return <Redirect href="/login" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
