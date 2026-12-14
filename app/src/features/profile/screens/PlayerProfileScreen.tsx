import { Redirect, router, useLocalSearchParams, usePathname } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { BadgeShowcase } from '@/features/badge';
import { useAuth } from '@/features/account';
import { FriendButton } from '@/features/friend';
import {
  CardBody,
  HISTORY_PERIODS,
  radarLines,
  strongestIndex,
  usePublicCard,
  type HistoryPeriod,
} from '@/features/rating';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  Button,
  Icon,
  Logo,
  Notice,
  PageHeader,
  Screen,
  Segmented,
  ShareLinkButton,
  Title,
  useWideLayout,
} from '@/shared/ui';

/**
 * A player's profile (US-61), read only: their card, radar and record over a period, as anyone
 * sees it. Opened from a friend, a team or a match, or from a shared link, even without an
 * account: the visitor is then offered to sign up. A logged-in player can ask them as a friend.
 */
export function PlayerProfileScreen() {
  const { colors } = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const auth = useAuth();
  const [period, setPeriod] = useState<HistoryPeriod>('ALL_TIME');
  const card = usePublicCard(id, DEFAULT_SPORT, period);
  // Null until the visitor picks a branch: the strongest one is selected meanwhile.
  const [picked, setSelected] = useState<number | null>(null);
  const signedIn = auth.status === 'signedIn';
  const mine = signedIn && auth.playerId === id;
  const wide = useWideLayout();
  // #289: a logged-in player sees a profile inside the app, its menu kept: "/player?id=", in the
  // tabs. "/players/<id>" stays the public page of a shared link, for visitors.
  const pathname = usePathname();
  const inTabs = pathname === '/player';
  if (signedIn && !inTabs) {
    return <Redirect href={{ pathname: '/player', params: { id } }} />;
  }

  const canGoBack = inTabs || router.canGoBack();
  const back = (
    <View className="flex-row items-center justify-between">
      {/* In the app, always the way back (home when the profile was opened first). */}
      {canGoBack ? <BackButton /> : <Logo />}
      {signedIn ? null : (
        <Button
          label="Se connecter"
          variant="secondary"
          size="sm"
          onPress={() => router.push('/login')}
        />
      )}
    </View>
  );

  if (card.isPending) {
    return (
      <Screen wideColumn insideTabs={inTabs}>
        {back}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du profil" />
      </Screen>
    );
  }
  if (card.isError) {
    return (
      <Screen wideColumn insideTabs={inTabs}>
        {back}
        <Notice tone="error" message="Ce profil n’a pas pu être chargé. Réessaie plus tard." />
      </Screen>
    );
  }
  if (!card.data) {
    return (
      <Screen wideColumn insideTabs={inTabs}>
        {back}
        <Notice tone="info" message="Ce profil n’existe pas, ou ce joueur n’a pas de compte." />
      </Screen>
    );
  }

  const profile = card.data;
  const name = profile.displayName ?? '';
  const lines = radarLines(profile);
  const selected = Math.min(picked ?? strongestIndex(lines), lines.length - 1);

  return (
    <Screen wideColumn insideTabs={inTabs}>
      {/* A visitor without the app: the logo and "Se connecter" above the name. */}
      {signedIn && canGoBack ? null : back}
      {/* #289: like every page, the back arrow beside the name and sharing at the end of the
          line; under them where I stand with this player (a pill "Ton ami", or the button to
          ask). On a phone, sharing is its icon alone. */}
      <View className="gap-3">
        <PageHeader
          leading={signedIn && canGoBack ? <BackButton /> : undefined}
          action={
            <ShareLinkButton
              path={`/players/${id}`}
              title={mine ? 'Mon profil sur PackSport' : `Le profil de ${name} sur PackSport`}
              label={mine ? 'Partager mon profil' : 'Partager'}
              accessibilityLabel={mine ? 'Partager mon profil' : `Partager le profil de ${name}`}
              iconOnly={!wide}
            />
          }
        >
          <Title subtitle={profile.handle ? `@${profile.handle}` : undefined}>{name}</Title>
        </PageHeader>
        {mine ? (
          <Text className="font-body text-sm text-ink-muted">
            C’est ton profil, tel que les autres le voient.
          </Text>
        ) : signedIn ? (
          <FriendButton playerId={id} sex={profile.sex} />
        ) : null}
      </View>

      {signedIn ? null : (
        <Notice
          tone="info"
          message={`Toi aussi, fais-toi noter par tes coéquipiers et suis ta progression, comme ${name}.`}
          action={
            <Button label="Créer mon compte" size="sm" onPress={() => router.push('/sign-up')} />
          }
        />
      )}

      <CardBody
        card={profile}
        lines={lines}
        period={period}
        selected={selected}
        onSelect={setSelected}
        title={mine ? 'Mon profil' : 'Son profil'}
        ownCard={mine}
        top={
          <Segmented
            options={HISTORY_PERIODS}
            value={period}
            onChange={setPeriod}
            label="Période"
          />
        }
      />
      {/* #56: the badges unlocked, progression first. */}
      <BadgeShowcase playerId={id} mine={mine} />
      <View className="flex-row items-center gap-1.5">
        <Icon name="check" size={14} color={colors['ink-muted']} />
        <Text className="font-body text-xs text-ink-muted">
          Les notes restent anonymes : seules les moyennes de la carte sont visibles.
        </Text>
      </View>
    </Screen>
  );
}
