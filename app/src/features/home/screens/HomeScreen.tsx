import { Text, View } from 'react-native';

import { useAuth, useMe, useResendConfirmation } from '@/features/account';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { Button, Notice, Screen } from '@/shared/ui';

/**
 * Home of a logged-in player. For now it proves the plumbing: who is logged in, the email
 * reminder, and the sport configuration read from the API. Card, rating and radar screens
 * come with their stories (#40, #49, #50, #51).
 */
export function HomeScreen() {
  const { signOut } = useAuth();
  const me = useMe();
  const sport = useSport(DEFAULT_SPORT);
  const resend = useResendConfirmation();

  return (
    <Screen>
      <View className="gap-1">
        <Text className="text-sm font-semibold uppercase tracking-wider text-brand">PackSport</Text>
        <Text accessibilityRole="header" className="text-3xl font-bold text-ink">
          Salut {me.data?.displayName ?? '…'}
        </Text>
        {me.data?.handle ? (
          <Text className="text-base text-ink-muted">{me.data.handle}</Text>
        ) : null}
      </View>

      {me.data && !me.data.emailVerified ? (
        <View className="gap-3">
          <Notice
            tone="info"
            message={
              resend.data
                ? `Email envoyé à ${me.data.email}. Clique sur le lien pour confirmer.`
                : `Confirme ton email (${me.data.email}) avec le lien reçu à l’inscription.`
            }
          />
          {!resend.data ? (
            <Button
              label="Renvoyer l’email"
              variant="secondary"
              loading={resend.isPending}
              onPress={() => resend.mutate()}
            />
          ) : null}
        </View>
      ) : null}

      <View className="gap-3 rounded-xl border border-line bg-surface p-4">
        <Text accessibilityRole="header" className="text-lg font-semibold text-ink">
          {sport.data?.name ?? DEFAULT_SPORT}
        </Text>
        <Text className="text-sm text-ink-muted">
          Formats :{' '}
          {sport.data?.formats?.map((players) => `${players} contre ${players}`).join(', ') ?? '…'}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {sport.data?.ratingCategories?.map((category) => (
            <View
              key={category.code}
              className={`rounded-full px-3 py-1 ${category.inRadar ? 'bg-brand-soft' : 'bg-gold-soft'}`}
            >
              <Text className={`text-sm ${category.inRadar ? 'text-brand-dark' : 'text-gold'}`}>
                {category.name}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <Button label="Se déconnecter" variant="secondary" onPress={signOut} />
    </Screen>
  );
}
