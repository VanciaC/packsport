import { Link, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Text } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Notice, Screen } from '@/shared/ui';

import { useConfirmEmail } from '../api/useConfirmEmail';

/** Opened from the confirmation email (US-01): /confirm-email?token=... Works once, for 48 hours. */
export function ConfirmEmailScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const confirmation = useConfirmEmail(token);
  const result = confirmation.data;
  const { colors } = useTheme();

  return (
    <Screen>
      <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
        Confirmation de l’email
      </Text>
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
        <Link href="/" className="self-center text-base text-brand underline">
          Aller à l’accueil
        </Link>
      ) : null}
    </Screen>
  );
}
