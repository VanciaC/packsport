import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { turnPushOffHere } from '@/features/notification';
import { publicApi } from '@/shared/api/client';
import { problemDetail } from '@/shared/api/problem';

import {
  currentSession,
  endSession,
  onSessionChange,
  refresh,
  startSession,
} from '../model/session';
import type { SignUpForm } from '../model/signUp';

type Status = 'loading' | 'signedIn' | 'signedOut';

type Auth = {
  status: Status;
  playerId: string | null;
  /** Resolves with an error message to show, or null when logged in. */
  signIn: (email: string, password: string) => Promise<string | null>;
  /**
   * Signs up and logs in at once (US-01). With a guest's link (US-52), the account takes back
   * that guest's profile. Resolves with an error message, or null.
   */
  signUp: (form: SignUpForm, claimToken?: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

/**
 * Who is logged in, for every screen (like Laravel's `auth()` helper). At start, it tries
 * the refresh token kept from the last visit, so a returning player skips the login screen.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [playerId, setPlayerId] = useState<string | null>(null);

  useEffect(() => {
    let wasSignedIn = false;
    const unsubscribe = onSessionChange((tokens) => {
      setPlayerId(tokens?.playerId ?? null);
      setStatus(tokens ? 'signedIn' : 'signedOut');
      if (!tokens && wasSignedIn) {
        // Another player may log in next: drop everything cached for this one. Only on a real
        // logout: a call made while logged out also ends here, and clearing then would cancel
        // the public queries in flight, which would start again, and again.
        queryClient.clear();
      }
      wasSignedIn = tokens !== null;
    });
    refresh().then((tokens) => {
      if (!tokens) {
        setStatus('signedOut');
      }
    });
    return unsubscribe;
  }, [queryClient]);

  const value = useMemo<Auth>(
    () => ({
      status,
      playerId,
      async signIn(email, password) {
        const { data, error, response } = await publicApi.POST('/api/auth/login', {
          body: { email, password },
        });
        if (data) {
          await startSession(data);
          return null;
        }
        if (response.status === 429) {
          const minutes = Math.ceil(Number(response.headers.get('Retry-After') ?? 900) / 60);
          return `Trop d’essais. Réessaie dans ${minutes} min.`;
        }
        if (response.status === 401) {
          return 'Email ou mot de passe incorrect.';
        }
        return problemDetail(error) ?? 'Connexion impossible. Réessaie plus tard.';
      },
      async signUp({ email, password, nickname, fullName, sex }, claimToken) {
        const { data, error, response } = await publicApi.POST('/api/auth/register', {
          body: {
            email: email.trim(),
            password,
            nickname: nickname.trim() || undefined,
            fullName: fullName.trim() || undefined,
            sex: sex ?? undefined,
            claimToken,
          },
        });
        if (data) {
          await startSession(data);
          return null;
        }
        if (response.status === 409 && claimToken) {
          return 'Un compte existe déjà avec cet email : ce profil d’invité ne peut pas y être rattaché. Inscris-toi avec un autre email.';
        }
        if (response.status === 409) {
          return 'Un compte existe déjà avec cet email. Connecte-toi, ou réinitialise ton mot de passe.';
        }
        if (response.status === 400) {
          const detail = problemDetail(error);
          if (claimToken && detail?.includes('guest')) {
            return 'Ce lien de récupération ne marche plus. Demande un nouveau lien à celui qui te l’a envoyé.';
          }
          return detail ?? 'Vérifie les informations saisies.';
        }
        return 'Inscription impossible pour le moment. Réessaie plus tard.';
      },
      async signOut() {
        // #381: the next player on this device must not get this one's pushes. First, while the
        // session still allows the call.
        await turnPushOffHere();
        const refreshToken = currentSession()?.refreshToken;
        if (refreshToken) {
          // Best effort: the session ends on this device even if the API can't be reached.
          await publicApi
            .POST('/api/auth/logout', { body: { refreshToken } })
            .catch(() => undefined);
        }
        await endSession();
      },
    }),
    [status, playerId],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return auth;
}
