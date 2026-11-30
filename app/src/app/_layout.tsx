import '../global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { AuthProvider, connectApiToSession } from '@/features/account';
import { ThemeProvider, useTheme } from '@/shared/theme';

// Every `api` call carries the logged-in player's token (shared/ can't import features itself).
connectApiToSession();

/**
 * The root of the app, wrapping every screen: the light or dark theme of the device, the API
 * cache (TanStack Query, the client-side equivalent of Laravel's cache for API answers) and
 * the login session.
 * Routes are files in src/app, like Laravel's routes but one file per screen.
 */
export default function RootLayout() {
  // One cache per app run. In state, so a re-render never creates a new one.
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemedStack />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

/** Inside ThemeProvider, so it can read the current scheme. */
function ThemedStack() {
  const { scheme, colors } = useTheme();
  return (
    <>
      {/* Light icons on a dark page, dark icons on a light one. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {/* The navigator's own background shows during transitions: keep it on the page colour. */}
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}
      />
    </>
  );
}
