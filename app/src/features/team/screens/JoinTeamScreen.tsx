import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useAuth } from '@/features/account';
import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Button, Crest, Logo, Notice, Panel, Screen, Title } from '@/shared/ui';

import { useJoinTeam, useTeamLink } from '../api/useTeamLink';
import { useNowInTeam } from '../components/useNowInTeam';
import { joinPath } from '../model/teamLink';
import { memberCount } from '../model/teams';

/**
 * The page a team's invitation link opens (US-08), with or without an account: the team, then
 * "Rejoindre l'équipe" for a logged-in player, or create an account / log in, which come back
 * here (`?next=`) to join. Joining needs no answer from the captain: the link is their consent.
 */
export function JoinTeamScreen() {
  const { colors } = useTheme();
  const { token } = useLocalSearchParams<{ token: string }>();
  const auth = useAuth();
  const link = useTeamLink(token);
  const join = useJoinTeam(token ?? '');
  const nowInTeam = useNowInTeam();
  const [error, setError] = useState<string | null>(null);
  const next = joinPath(token ?? '');

  const header = (
    <View className="pb-2 pt-8">
      <Logo />
    </View>
  );

  if (link.isPending || auth.status === 'loading') {
    return (
      <Screen>
        {header}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de l’équipe" />
      </Screen>
    );
  }

  if (!link.data) {
    return (
      <Screen>
        {header}
        <Title>Lien d’invitation</Title>
        <Notice
          tone="info"
          message={
            link.isError
              ? 'L’équipe n’a pas pu être chargée. Réessaie dans un instant.'
              : 'Ce lien ne marche plus : le capitaine l’a désactivé ou en a créé un nouveau. Demande-lui le bon lien.'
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

  const team = link.data;
  const name = team.name ?? '';

  async function submit() {
    setError(null);
    const result = await join.mutateAsync();
    if ('error' in result) setError(result.error);
    else {
      router.replace('/teams');
      // #357: says it, the team's page one tap away.
      nowInTeam({ id: result.teamId, name, crestUrl: team.crestUrl, color: team.color });
    }
  }

  return (
    <Screen>
      {header}
      <Title subtitle="On t’invite à rejoindre une équipe">{name}</Title>
      <Panel
        title={name}
        hint={[
          team.captainName ? `Capitaine : ${team.captainName}` : null,
          memberCount(team.memberCount ?? 0),
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <View className="flex-row items-center gap-3">
          <Crest name={name} uri={apiUrl(team.crestUrl)} color={team.color} size={56} />
          {team.handle ? (
            <Text selectable className="min-w-0 flex-1 font-body text-sm text-ink-muted">
              Identifiant : <Text className="font-body-semibold text-ink">{team.handle}</Text>
            </Text>
          ) : null}
        </View>
      </Panel>
      {error ? <Notice tone="error" message={error} /> : null}
      {auth.status === 'signedIn' ? (
        <Button label="Rejoindre l’équipe" onPress={submit} loading={join.isPending} />
      ) : (
        <View className="gap-3">
          <Text className="font-body text-sm text-ink-muted">
            Crée ton compte PackSport, ou connecte-toi : tu rejoins l’équipe juste après.
          </Text>
          <Button
            label="Créer mon compte"
            onPress={() => router.push({ pathname: '/sign-up', params: { next } } as Href)}
          />
          <Button
            label="J’ai déjà un compte"
            variant="secondary"
            onPress={() => router.push({ pathname: '/login', params: { next } } as Href)}
          />
        </View>
      )}
    </Screen>
  );
}
