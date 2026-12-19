import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button, Logo, Notice, Screen, TextField, Title } from '@/shared/ui';

import { useResetPassword } from '../api/usePasswordReset';
import { PasswordRules } from '../components/PasswordRules';
import { passwordMissing } from '../model/signUp';

/**
 * Opened from the reset email (US-02): /reset-password?token=... The API checks the
 * password policy and logs the player out everywhere once it is changed.
 */
export function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  // #369: the rules missing turn red once the player tried to send.
  const [tried, setTried] = useState(false);
  const reset = useResetPassword();
  const error = formError ?? reset.data ?? null;
  const done = reset.isSuccess && reset.data === null;

  function submit() {
    if (!token) {
      setFormError('Ce lien est incomplet. Ouvre-le depuis l’email reçu.');
      return;
    }
    setTried(true);
    const missing = passwordMissing(password);
    if (missing.length > 0) {
      setFormError(`Ton mot de passe doit avoir ${missing.join(', ')}.`);
      return;
    }
    if (password !== confirmation) {
      setFormError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setFormError(null);
    reset.mutate({ token, newPassword: password });
  }

  return (
    <Screen>
      <Logo />
      <Title>Nouveau mot de passe</Title>
      {error ? <Notice tone="error" message={error} /> : null}
      {done ? (
        <Notice tone="success" message="Mot de passe changé. Connecte-toi avec le nouveau." />
      ) : (
        <>
          <TextField
            label="Nouveau mot de passe"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
          />
          <PasswordRules password={password} strict={tried} />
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
            loading={reset.isPending}
            disabled={!password || !confirmation}
          />
        </>
      )}
      <Link href="/login" className="self-center font-body-semibold text-base text-brand underline">
        Aller à la connexion
      </Link>
    </Screen>
  );
}
