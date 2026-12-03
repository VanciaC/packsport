import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { useTheme } from '@/shared/theme';
import { Button, EqualGrid, Notice, Screen, Title, useWideLayout, ScrollAnchor } from '@/shared/ui';

import { useMatchDraft, useWriteMatchDraft } from '../api/useMatchDraft';
import { useMyMatches } from '../api/useMyMatches';
import { draftSummary } from '../model/draft';
import { ChallengesPanel } from '../components/ChallengesPanel';
import { MatchCard } from '../components/MatchCard';
import { MatchInvitations } from '../components/MatchInvitations';

/**
 * "Mes matchs" (US-13, #32): the matches the player played in or created, latest first, as
 * scoreboards; "Enregistrer un match" to record one, "Défier une équipe" to set up one to come
 * (US-53), with the challenges of the player's teams. On a wide window, two cards per row, in the
 * page's two columns.
 */
export function MatchesScreen() {
  const { colors } = useTheme();
  const matches = useMyMatches();
  const wide = useWideLayout();
  const list = matches.data ?? [];
  const me = useMe();
  const draft = useMatchDraft(me.data?.playerId);
  const write = useWriteMatchDraft(me.data?.playerId);

  return (
    <Screen insideTabs>
      <View className="flex-row items-center justify-between gap-3">
        {/* min-w-0 flex-1: a long subtitle wraps instead of pushing the avatar off the screen. */}
        <View className="min-w-0 flex-1">
          <Title subtitle="Tes matchs joués ou créés, du plus récent au plus ancien">
            Mes matchs
          </Title>
        </View>
        <MyAvatarLink />
      </View>
      {draft.data ? (
        // A match being entered (#153): resumed where the player left it, or thrown away.
        <View className="gap-3 rounded-2xl border-2 border-dashed border-brand bg-raised p-4">
          <View className="gap-0.5">
            <Text className="font-display-bold text-lg uppercase text-brand">
              Brouillon de match
            </Text>
            <Text className="font-body text-sm text-ink-muted">{draftSummary(draft.data)}</Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Button label="Reprendre" size="sm" onPress={() => router.push('/new-match')} />
            <Button
              label="Supprimer"
              variant="danger"
              size="sm"
              onPress={() => write.mutate(null)}
            />
          </View>
        </View>
      ) : (
        <View className={wide ? 'flex-row gap-3 self-start' : 'gap-3'}>
          <Button label="Enregistrer un match" onPress={() => router.push('/new-match')} />
          <Button
            label="Défier une équipe"
            variant="secondary"
            onPress={() => router.push('/challenge')}
          />
        </View>
      )}
      {/* #86, #221: invitations to a match, answered here now that the home page only lists them. */}
      <ScrollAnchor id="match-invitations">
        <MatchInvitations />
      </ScrollAnchor>
      <ScrollAnchor id="challenges">
        <ChallengesPanel showSent />
      </ScrollAnchor>
      {matches.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement des matchs" />
      ) : matches.isError ? (
        <Notice tone="error" message="Tes matchs n’ont pas pu être chargés. Réessaie plus tard." />
      ) : list.length === 0 ? (
        <Notice
          tone="info"
          message="Aucun match pour l’instant. Crée le premier : la date, le lieu et qui a joué."
        />
      ) : (
        // Two equal columns on a wide window: every card has the same size (#45).
        <EqualGrid columns={wide ? 2 : 1}>
          {list.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </EqualGrid>
      )}
    </Screen>
  );
}
