import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { problemDetail, publicApi } from '@/api/client';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';

/**
 * Opened from the reset email (US-02): /reset-password?token=... The API checks the
 * password policy and logs the player out everywhere once it is changed.
 */
export default function ResetPassword() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!token) {
      setError('Ce lien est incomplet. Ouvre-le depuis l’email reçu.');
      return;
    }
    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setSubmitting(true);
    const { response, error: apiError } = await publicApi.POST('/api/auth/password-reset/confirm', {
      body: { token, newPassword: password },
    });
    setSubmitting(false);
    if (response.ok) {
      setDone(true);
      setError(null);
    } else {
      setError(
        problemDetail(apiError) ?? 'Ce lien a expiré ou a déjà servi. Demande un nouveau lien.',
      );
    }
  }

  return (
    <Screen>
      <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
        Nouveau mot de passe
      </Text>
      {error ? <Notice tone="error" message={error} /> : null}
      {done ? (
        <Notice tone="success" message="Mot de passe changé. Connecte-toi avec le nouveau." />
      ) : (
        <>
          <TextField
            label="Nouveau mot de passe"
            hint="8 à 64 caractères, avec une lettre, un chiffre et un caractère spécial."
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
          />
          <TextField
            label="Confirme le mot de passe"
            value={confirmation}
            onChangeText={setConfirmation}
            secureTextEntry
            autoComplete="new-password"
            onSubmitEditing={submit}
          />
          <Button
            label="Changer le mot de passe"
            onPress={submit}
            loading={submitting}
            disabled={!password || !confirmation}
          />
        </>
      )}
      <Link href="/login" className="self-center text-base text-brand underline">
        Aller à la connexion
      </Link>
    </Screen>
  );
}
