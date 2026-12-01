import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { useTheme } from '@/shared/theme';
import { Button, Notice, Screen, Title, useWideLayout } from '@/shared/ui';

import { useMatchDraft, useWriteMatchDraft } from '../api/useMatchDraft';
import { useMyMatches } from '../api/useMyMatches';
import { draftSummary } from '../model/draft';
import { MatchCard } from '../components/MatchCard';

/**
 * "Mes matchs" (US-13, #32): the matches the player played in or created, latest first, as
 * scoreboards; "Nouveau match" to record one. On a wide window, two cards per row, in the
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
        <Title subtitle="Tes matchs joués ou créés, du plus récent au plus ancien">
          Mes matchs
        </Title>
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
        <View className={wide ? 'self-start' : ''}>
          <Button label="Nouveau match" onPress={() => router.push('/new-match')} />
        </View>
      )}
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
        <View className="flex-row flex-wrap gap-4">
          {list.map((match) => (
            <View key={match.id} className={wide ? 'min-w-[340px] flex-1 basis-[45%]' : 'w-full'}>
              <MatchCard match={match} />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
