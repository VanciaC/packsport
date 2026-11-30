import { Link } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button, Notice, Screen, TextField } from '@/shared/ui';

import { useRequestPasswordReset } from '../api/usePasswordReset';

/** US-02: asks the API to email a reset link. */
export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const request = useRequestPasswordReset();

  return (
    <Screen>
      <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
        Mot de passe oublié
      </Text>
      {request.isSuccess ? (
        <Notice
          tone="success"
          message="Si un compte existe avec cet email, tu vas recevoir un lien. Il est valable 1 heure."
        />
      ) : (
        <>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            inputMode="email"
            onSubmitEditing={() => request.mutate(email.trim())}
          />
          <Button
            label="Recevoir un lien"
            onPress={() => request.mutate(email.trim())}
            loading={request.isPending}
            disabled={!email}
          />
        </>
      )}
      <Link href="/login" className="self-center text-base text-brand underline">
        Retour à la connexion
      </Link>
    </Screen>
  );
}
