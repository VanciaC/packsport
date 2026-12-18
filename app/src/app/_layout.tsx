import '../global.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { AuthProvider, connectApiToSession } from '@/features/account';
import { setUpServiceWorker } from '@/shared/pwa';
import { fonts, ThemeProvider, useTheme } from '@/shared/theme';
import { AnnounceProvider, ToastProvider } from '@/shared/ui';

// Every `api` call carries the logged-in player's token (shared/ can't import features itself).
connectApiToSession();

// Keep the splash screen up until the fonts are loaded, so no text flashes in the system font.
SplashScreen.preventAutoHideAsync();
// Web only: the installable app's offline cache (public/sw.js). A no-op on iOS and Android.
setUpServiceWorker();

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
  // A font that fails to load (offline web) falls back to the system font: show the app anyway.
  const [fontsLoaded, fontError] = useFonts(fonts);
  const ready = fontsLoaded || fontError !== null;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            {/* #357: "Vous êtes maintenant amis avec…", above every page. */}
            <AnnounceProvider>
              <ThemedStack />
            </AnnounceProvider>
          </ToastProvider>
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
