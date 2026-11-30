import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';

export default function Login() {
  const { status, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status === 'signedIn') {
    return <Redirect href="/" />;
  }

  async function submit() {
    setSubmitting(true);
    setError(await signIn(email.trim(), password));
    setSubmitting(false);
  }

  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-sm font-semibold uppercase tracking-wider text-brand">PackSport</Text>
        <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
          Connexion
        </Text>
      </View>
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
      <Link href="/forgot-password" className="self-center text-base text-brand underline">
        Mot de passe oublié ?
      </Link>
    </Screen>
  );
}
