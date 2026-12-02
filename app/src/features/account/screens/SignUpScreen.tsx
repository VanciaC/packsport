import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Logo, Notice, Screen, TextField, Title } from '@/shared/ui';

import { useAuth } from '../api/AuthProvider';
import {
  FULL_NAME_MAX,
  NICKNAME_MAX,
  PASSWORD_MAX,
  confirmationProblem,
  passwordMissing,
  signUpProblem,
  type SignUpForm,
} from '../model/signUp';

/**
 * "Créer un compte" (US-01, #18): email, password typed twice (#182), and a nickname or a real name. The API logs
 * the player in at once and sends the confirmation email; the app then opens the
 * self-assessment (US-04), so the card can show "how I see myself" from day one.
 */
export function SignUpScreen() {
  const { status, signUp } = useAuth();
  const [form, setForm] = useState<SignUpForm>({
    email: '',
    password: '',
    confirmation: '',
    nickname: '',
    fullName: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  if (done) return <Redirect href="/self-assessment" />;
  // Already logged in (a returning player who opened this page): straight home.
  if (status === 'signedIn' && !submitting) return <Redirect href="/" />;

  const problem = signUpProblem(form);
  const missing = passwordMissing(form.password);
  const set = (change: Partial<SignUpForm>) => {
    setError(null);
    setForm({ ...form, ...change });
  };

  async function submit() {
    if (problem) return;
    setSubmitting(true);
    const refused = await signUp(form);
    setSubmitting(false);
    if (refused) setError(refused);
    else setDone(true);
  }

  return (
    <Screen>
      <View className="gap-2 pb-4 pt-8">
        <Logo size="lg" />
        <Text className="font-body-medium text-base text-ink-muted">
          Crée ta carte de joueur, notée par les autres joueurs.
        </Text>
      </View>
      <Title>Créer un compte</Title>
      {error ? <Notice tone="error" message={error} /> : null}
      <TextField
        label="Email"
        value={form.email}
        onChangeText={(email) => set({ email })}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        inputMode="email"
      />
      <TextField
        label="Mot de passe"
        hint={
          missing.length > 0
            ? `Encore : ${missing.join(', ')}.`
            : `C’est bon. ${PASSWORD_MAX} caractères maximum.`
        }
        value={form.password}
        onChangeText={(password) => set({ password })}
        secureTextEntry
        autoComplete="new-password"
      />
      <TextField
        label="Confirme le mot de passe"
        value={form.confirmation}
        onChangeText={(confirmation) => set({ confirmation })}
        error={confirmationProblem(form.password, form.confirmation)}
        secureTextEntry
        autoComplete="new-password"
      />
      <TextField
        label="Pseudo"
        hint="Le nom que verront les autres joueurs. Un tag de 3 caractères est ajouté pour te distinguer (Zizou#K7Q)."
        value={form.nickname}
        maxLength={NICKNAME_MAX}
        onChangeText={(nickname) => set({ nickname })}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextField
        label="Nom (facultatif si tu as un pseudo)"
        value={form.fullName}
        maxLength={FULL_NAME_MAX}
        onChangeText={(fullName) => set({ fullName })}
        autoComplete="name"
        onSubmitEditing={submit}
      />
      {/* Only once something is typed: an empty form is not an error yet. */}
      {problem && form.email && form.password ? (
        <Text className="font-body text-sm text-ink-muted">{problem}</Text>
      ) : null}
      <Button
        label="Créer mon compte"
        onPress={submit}
        loading={submitting}
        disabled={problem !== null}
      />
      <Link href="/login" className="self-center font-body-semibold text-base text-brand underline">
        J’ai déjà un compte
      </Link>
    </Screen>
  );
}
