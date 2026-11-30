import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';

import { problemDetail, publicApi } from '@/api/client';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';

type State = { kind: 'checking' } | { kind: 'done' } | { kind: 'failed'; message: string };

/**
 * Opened from the confirmation email (US-01): /confirm-email?token=... The token is sent
 * to the API as soon as the screen opens; it works once, for 48 hours.
 */
export default function ConfirmEmail() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  // A link without token fails right away; no need to wait for an effect.
  const [state, setState] = useState<State>(
    token
      ? { kind: 'checking' }
      : { kind: 'failed', message: 'Ce lien est incomplet. Ouvre-le depuis l’email reçu.' },
  );

  useEffect(() => {
    if (!token) {
      return;
    }
    publicApi.POST('/api/auth/confirm-email', { body: { token } }).then(({ response, error }) => {
      setState(
        response.ok
          ? { kind: 'done' }
          : {
              kind: 'failed',
              message:
                problemDetail(error) ??
                'Ce lien a expiré ou a déjà servi. Demande un nouvel email depuis l’app.',
            },
      );
    });
  }, [token]);

  return (
    <Screen>
      <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
        Confirmation de l’email
      </Text>
      {state.kind === 'checking' ? (
        <ActivityIndicator color="#1F7A4D" accessibilityLabel="Vérification du lien" />
      ) : null}
      {state.kind === 'done' ? (
        <Notice tone="success" message="Ton email est confirmé. Merci !" />
      ) : null}
      {state.kind === 'failed' ? <Notice tone="error" message={state.message} /> : null}
      {state.kind !== 'checking' ? (
        <Link href="/" className="self-center text-base text-brand underline">
          Aller à l’accueil
        </Link>
      ) : null}
    </Screen>
  );
}
