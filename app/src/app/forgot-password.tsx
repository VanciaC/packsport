import { Link } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { publicApi } from '@/api/client';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';

/** US-02: asks the API to email a reset link. */
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    await publicApi.POST('/api/auth/password-reset', { body: { email: email.trim() } });
    // The API answers the same whether the email has an account or not, so the screen does too.
    setSent(true);
    setSubmitting(false);
  }

  return (
    <Screen>
      <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
        Mot de passe oublié
      </Text>
      {sent ? (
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
            onSubmitEditing={submit}
          />
          <Button
            label="Recevoir un lien"
            onPress={submit}
            loading={submitting}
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
