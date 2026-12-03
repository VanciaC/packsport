import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Button, Logo, Notice, Panel, Screen, Title } from '@/shared/ui';

import { useAuth } from '../api/AuthProvider';
import { useGuestClaim } from '../api/useGuestClaim';
import { useMe } from '../api/useMe';
import { claimDeadline } from '../model/guestClaim';

/**
 * The page a guest's link opens (US-52): whose profile it is and who sent it. "Créer mon compte"
 * signs up on the guest's profile, so the matches and ratings follow. Someone already logged in
 * is told the link is for a new account only.
 */
export function ClaimGuestScreen() {
  const { colors } = useTheme();
  const { token } = useLocalSearchParams<{ token: string }>();
  const auth = useAuth();
  const claim = useGuestClaim(token);

  const header = (
    <View className="pb-2 pt-8">
      <Logo />
    </View>
  );

  if (claim.isPending || auth.status === 'loading') {
    return (
      <Screen>
        {header}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du profil" />
      </Screen>
    );
  }

  if (!claim.data) {
    return (
      <Screen>
        {header}
        <Title>Récupérer un profil</Title>
        <Notice
          tone="info"
          message={
            claim.isError
              ? 'Le profil n’a pas pu être chargé. Réessaie dans un instant.'
              : 'Ce lien ne marche plus : il a déjà servi, a expiré au bout de 7 jours, ou un nouveau lien l’a remplacé. Demande un nouveau lien à celui qui te l’a envoyé.'
          }
        />
        <View className="self-start">
          <Button
            label={auth.status === 'signedIn' ? 'Aller à l’accueil' : 'Se connecter'}
            variant="secondary"
            onPress={() => router.replace(auth.status === 'signedIn' ? '/' : '/login')}
          />
        </View>
      </Screen>
    );
  }

  const { guestName, invitedByName, expiresAt } = claim.data;
  const until = claimDeadline(expiresAt);

  return (
    <Screen>
      {header}
      <Title subtitle="Tes matchs et tes notes t’attendent">Récupère ton profil</Title>
      <Panel title={guestName ?? ''} hint={until ? `Lien valable jusqu’au ${until}` : undefined}>
        <Text className="font-body text-base text-ink">
          {invitedByName
            ? `${invitedByName} t’a ajouté à ses matchs sous le nom « ${guestName} ».`
            : `Tu as joué sous le nom « ${guestName} ».`}{' '}
          Avec ton compte, tu retrouves ces matchs, tes stats et les notes reçues, et tu peux noter
          à ton tour.
        </Text>
      </Panel>
      {auth.status === 'signedIn' ? (
        <AlreadySignedIn token={token ?? ''} guestName={guestName ?? ''} />
      ) : (
        <View className="gap-3">
          <Button
            label="Créer mon compte"
            onPress={() =>
              router.push({ pathname: '/sign-up', params: { claim: token ?? '' } } as Href)
            }
          />
          <Text className="font-body text-sm text-ink-muted">
            Avec un email qui n’a pas encore de compte : un compte existant ne peut pas reprendre ce
            profil.
          </Text>
        </View>
      )}
    </Screen>
  );
}

/**
 * Logged in: this link is for creating an account, never for taking a guest into an existing
 * one, which could overwrite data no one meant to touch. The player may log out to create it.
 */
function AlreadySignedIn({ token, guestName }: { token: string; guestName: string }) {
  const { signOut } = useAuth();
  const me = useMe();
  const [leaving, setLeaving] = useState(false);

  return (
    <View className="gap-3">
      <Notice
        tone="info"
        message={`Tu es déjà ${agree(me.data?.sex, 'connecté', 'connectée')}. Ce lien sert à créer un nouveau compte pour « ${guestName} » : il ne peut pas être rattaché à un compte existant.`}
      />
      <View className="self-start">
        <Button
          label="Me déconnecter pour créer le compte"
          variant="secondary"
          loading={leaving}
          onPress={async () => {
            setLeaving(true);
            await signOut();
            router.replace({ pathname: '/sign-up', params: { claim: token } } as Href);
          }}
        />
      </View>
    </View>
  );
}
