import { View } from 'react-native';

import { useAuth, useMe, useResendConfirmation } from '@/features/account';
import { CardPreview } from '@/features/rating';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { Avatar, Button, Logo, Notice, Screen, Title, useWideLayout } from '@/shared/ui';

/**
 * Home of a logged-in player, after the "Accueil" mock-up. It shows what the API serves
 * today: the greeting, the email reminder and the player card. The mock-up's match to rate,
 * next match, form and badge blocks come with their stories (#37, #39, #52, #56).
 * On a wide window (#123), the sidebar holds the logo and the blocks keep a readable width.
 */
export function HomeScreen() {
  const { signOut } = useAuth();
  const me = useMe();
  const resend = useResendConfirmation();
  const wide = useWideLayout();
  const name = me.data?.displayName ?? '';
  const avatar = name ? <Avatar name={name} photoUri={apiUrl(me.data?.photoUrl)} /> : null;
  const greeting = <Title subtitle={me.data?.handle}>Salut {name || '…'}</Title>;

  return (
    <Screen insideTabs>
      {wide ? (
        <View className="flex-row items-center justify-between">
          {greeting}
          {avatar}
        </View>
      ) : (
        <>
          <View className="flex-row items-center justify-between">
            <Logo />
            {avatar}
          </View>
          {greeting}
        </>
      )}

      <View className={wide ? 'w-full max-w-2xl gap-5' : 'gap-5'}>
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

        <CardPreview playerId={me.data?.playerId} sportCode={DEFAULT_SPORT} />

        <Button label="Se déconnecter" variant="secondary" onPress={signOut} />
      </View>
    </Screen>
  );
}
