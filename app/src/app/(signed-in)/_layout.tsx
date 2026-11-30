import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/features/account';
import { useTheme } from '@/shared/theme';

/**
 * Screens for logged-in players: the "(signed-in)" folder groups them without adding to the URL.
 * Like a Laravel route group behind the `auth` middleware.
 */
export default function SignedInLayout() {
  const { status } = useAuth();
  const { colors } = useTheme();
  if (status === 'loading') {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
      </View>
    );
  }
  if (status === 'signedOut') {
    return <Redirect href="/login" />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
