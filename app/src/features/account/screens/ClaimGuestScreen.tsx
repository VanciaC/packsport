import { type Href, router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { agree } from '@/shared/grammar';
import { useTheme } from '@/shared/theme';
import { Button, ConfirmButton, Logo, Notice, Panel, Screen, Title } from '@/shared/ui';

import { useAuth } from '../api/AuthProvider';
import { useGuestClaim, useMergeGuest } from '../api/useGuestClaim';
import { useMe } from '../api/useMe';
import { claimDeadline, claimPath } from '../model/guestClaim';

/**
 * The page a guest's link opens (US-52): whose profile it is and who sent it. Without an
 * account, "Créer mon compte" signs up on the guest's profile, so the matches and ratings follow;
 * with one, the guest's profile is merged into it, unless both played the same match.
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
        <MergeGuest token={token ?? ''} guestName={guestName ?? ''} />
      ) : (
        <View className="gap-3">
          <Button
            label="Créer mon compte"
            onPress={() =>
              router.push({ pathname: '/sign-up', params: { claim: token ?? '' } } as Href)
            }
          />
          <Button
            label="J’ai déjà un compte"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/login',
                params: { next: claimPath(token ?? '') },
              } as Href)
            }
          />
        </View>
      )}
    </Screen>
  );
}

/**
 * Logged in: the guest is merged into the account, after a confirmation; refused when both
 * played the same match. Its own component, so the account is asked for only when there is one.
 */
function MergeGuest({ token, guestName }: { token: string; guestName: string }) {
  const merge = useMergeGuest(token);
  const me = useMe();
  const refused = merge.data ?? null;

  return (
    <View className="gap-3">
      <Text className="font-body text-sm text-ink-muted">
        Tu es déjà {agree(me.data?.sex, 'connecté', 'connectée')} : le profil « {guestName} » sera
        fusionné dans ton compte, puis disparaîtra. Si tu n’es pas {guestName}, ne fais rien.
      </Text>
      {refused ? (
        <Notice
          tone="error"
          message={
            refused.sharedMatches && refused.sharedMatches.length > 0
              ? `${refused.error} (${refused.sharedMatches.map((date) => claimDeadline(date)).join(', ')})`
              : refused.error
          }
        />
      ) : null}
      <View className="self-start">
        <ConfirmButton
          label="Récupérer ce profil"
          title={`Fusionner « ${guestName} » dans ton compte ?`}
          message="Ses matchs, ses stats et ses notes passent sur ton compte. C’est définitif."
          confirmLabel="Fusionner"
          loading={merge.isPending}
          onConfirm={async () => {
            if ((await merge.mutateAsync()) === null) router.replace('/card');
          }}
        />
      </View>
    </View>
  );
}
