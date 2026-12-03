import { type Href, Link, Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Logo, Notice, Screen, TextField, Title } from '@/shared/ui';

import { useAuth } from '../api/AuthProvider';
import { safeNext } from '../model/next';

/**
 * The door of the app. No mock-up for it yet: it takes the identity of the others (night
 * blue, yellow pill button) and keeps the logo big, since it is the first screen a player sees.
 * `?next=/join/…` brings the player back to the page that sent them here, once logged in (US-08).
 */
export function LoginScreen() {
  const { status, signIn } = useAuth();
  const params = useLocalSearchParams();
  const next = safeNext(params.next);
  // US-06: back here right after deleting the account.
  const deleted = params.deleted === '1';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'signedIn') {
    return <Redirect href={(next ?? '/') as Href} />;
  }

  async function submit() {
    setSubmitting(true);
    setError(await signIn(email.trim(), password));
    setSubmitting(false);
  }

  return (
    <Screen>
      <View className="gap-2 pb-4 pt-8">
        <Logo size="lg" />
        <Text className="font-body-medium text-base text-ink-muted">
          Ta carte de joueur, notée par les autres joueurs.
        </Text>
      </View>
      <Title>Connexion</Title>
      {deleted ? (
        <Notice tone="success" message="Ton compte a été supprimé. À bientôt sur le terrain !" />
      ) : null}
      {error ? <Notice tone="error" message={error} /> : null}
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        inputMode="email"
      />
      <TextField
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={submit}
      />
      <Button
        label="Se connecter"
        onPress={submit}
        loading={submitting}
        disabled={!email || !password}
      />
      <Link
        href="/forgot-password"
        className="self-center font-body-semibold text-base text-brand underline"
      >
        Mot de passe oublié ?
      </Link>
      <Link
        href={next ? { pathname: '/sign-up', params: { next } } : '/sign-up'}
        className="self-center font-body-semibold text-base text-brand underline"
      >
        Pas encore de compte ? Crée-le
      </Link>
    </Screen>
  );
}
