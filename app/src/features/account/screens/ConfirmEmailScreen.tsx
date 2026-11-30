import { Link, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Logo, Notice, Screen, Title } from '@/shared/ui';

import { useConfirmEmail } from '../api/useConfirmEmail';

/** Opened from the confirmation email (US-01): /confirm-email?token=... Works once, for 48 hours. */
export function ConfirmEmailScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const confirmation = useConfirmEmail(token);
  const result = confirmation.data;
  const { colors } = useTheme();

  return (
    <Screen>
      <Logo />
      <Title>Confirmation de l’email</Title>
      {!token ? (
        <Notice tone="error" message="Ce lien est incomplet. Ouvre-le depuis l’email reçu." />
      ) : null}
      {token && confirmation.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Vérification du lien" />
      ) : null}
      {result?.confirmed ? (
        <Notice tone="success" message="Ton email est confirmé. Merci !" />
      ) : null}
      {result && !result.confirmed ? <Notice tone="error" message={result.message} /> : null}
      {!token || result ? (
        <Link href="/" className="self-center font-body-semibold text-base text-brand underline">
          Aller à l’accueil
        </Link>
      ) : null}
    </Screen>
  );
}
