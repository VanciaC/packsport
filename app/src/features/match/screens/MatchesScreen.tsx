import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { useChallenges } from '@/features/team';
import { useTheme } from '@/shared/theme';
import {
  Button,
  EqualGrid,
  Notice,
  NewsPanel,
  PageHeader,
  PageTabs,
  Screen,
  ScrollAnchor,
  SectionSlide,
  SectionStage,
  SectionTitle,
  Title,
  useWideLayout,
} from '@/shared/ui';
import { anchors } from '@/shared/links';

import { useMatchDraft, useWriteMatchDraft } from '../api/useMatchDraft';
import { useMatchInvitations } from '../api/useMatchInvitations';
import { useMyMatches } from '../api/useMyMatches';
import { useOpponentRequests } from '../api/useOpponentRequests';
import { useScoreContests } from '../api/useScoreContests';
import { ChallengesReceived, ChallengesSent } from '../components/ChallengesPanel';
import { MatchCard } from '../components/MatchCard';
import { MatchInvitations } from '../components/MatchInvitations';
import { OpponentRequests } from '../components/OpponentRequests';
import { PlayedMatches } from '../components/PlayedMatches';
import { ScoreContests } from '../components/ScoreContests';
import { draftSummary } from '../model/draft';
import { followUps } from '../model/followUps';
import {
  firstTab,
  focusTab,
  isUpcoming,
  MATCH_TABS,
  sentToShow,
  splitMatches,
  type MatchTab,
} from '../model/matchTabs';

/**
 * "Mes matchs" (US-13, #32), in two tabs so what is to come never mixes with what was played:
 * "À venir", the challenges (US-53), the invitations and the next matches, soonest first; "Joués",
 * the matches my team must confirm (#270), the contested scores (#297) and the history. Each tab counts what waits for an
 * answer in it. The action follows the tab (#352), so a match to come is never mistaken for one
 * already played: "Organiser un match" in "À venir", "Ajouter un match joué" in "Joués", each
 * saying what it is for. A draft being entered (#153) shows above both. A link to a section
 * (`?focus=`) opens its tab.
 */
export function MatchesScreen() {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const { focus, at } = useLocalSearchParams<{ focus?: string; at?: string }>();
  const matches = useMyMatches();
  const challenges = useChallenges();
  const invitations = useMatchInvitations();
  const requests = useOpponentRequests();
  const contests = useScoreContests();
  const me = useMe();
  const draft = useMatchDraft(me.data?.playerId);
  const write = useWriteMatchDraft(me.data?.playerId);

  const { upcoming, played } = splitMatches(matches.data ?? []);
  const received = (challenges.data?.received ?? []).filter((challenge) => isUpcoming(challenge));
  const sent = sentToShow(
    challenges.data?.sent ?? [],
    new Set((matches.data ?? []).map((match) => match.id ?? '')),
  );
  const invited = invitations.data ?? [];
  const playedInvitations = invited.filter((invitation) => invitation.played);
  const nextInvitations = invited.filter((invitation) => !invitation.played);
  const toAnswer = {
    upcoming: received.length + nextInvitations.length,
    played:
      (requests.data?.length ?? 0) +
      (contests.data?.length ?? 0) +
      playedInvitations.length +
      // #349: the scores my team must answer.
      followUps(matches.data ?? []).scoresToConfirm.length,
  };

  // The tab picked by hand, until a new link (another `at`) opens the page at a section.
  const [picked, setPicked] = useState<{ tab: MatchTab; at: string | undefined } | null>(null);
  const loading =
    matches.isPending ||
    challenges.isPending ||
    invitations.isPending ||
    requests.isPending ||
    contests.isPending;
  const linked = picked?.at === at ? null : focusTab(focus, invited);
  const tab = linked ?? picked?.tab ?? null;
  // Nothing picked: chosen once everything is there, then kept, so answering the last challenge
  // does not turn the page to the other tab.
  if (tab === null && !loading) {
    setPicked({ tab: firstTab({ toAnswer, upcoming: upcoming.length + sent.length }), at });
  }

  return (
    <Screen insideTabs>
      <PageHeader action={<MyAvatarLink />}>
        <Title subtitle="Ceux qui arrivent, et ceux que tu as joués">Mes matchs</Title>
      </PageHeader>
      {/* #392: what waits on the matches, one row per thing to do. */}
      <NewsPanel pages={['matches']} />
      {draft.data ? (
        // A match being entered (#153): resumed where the player left it, or thrown away.
        // Centred on a phone, the buttons sharing the line; on one line on a wide window.
        <View
          className={`rounded-2xl border-2 border-dashed border-brand bg-raised p-4 ${
            wide ? 'flex-row items-center gap-4' : 'gap-4'
          }`}
        >
          <View className={`gap-0.5 ${wide ? 'min-w-0 flex-1' : 'items-center'}`}>
            <Text className="font-display-bold text-xl uppercase text-brand">
              Brouillon de match
            </Text>
            <Text className={`font-body text-sm text-ink-muted ${wide ? '' : 'text-center'}`}>
              {draftSummary(draft.data)}
            </Text>
          </View>
          <View className="flex-row gap-3">
            <View className={wide ? '' : 'flex-1'}>
              <Button
                label="Supprimer"
                variant="danger"
                size="sm"
                onPress={() => write.mutate(null)}
              />
            </View>
            <View className={wide ? '' : 'flex-1'}>
              <Button label="Reprendre" size="sm" onPress={() => router.push('/new-match')} />
            </View>
          </View>
        </View>
      ) : null}
      {tab === null ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement des matchs" />
      ) : (
        <SectionStage
          section={tab}
          gap={wide ? 24 : 20}
          header={
            <PageTabs
              label="Mes matchs"
              value={tab}
              onChange={(next) => setPicked({ tab: next, at })}
              tabs={MATCH_TABS.map((value) => ({
                value,
                label: value === 'upcoming' ? 'À venir' : 'Joués',
                count: toAnswer[value],
              }))}
            />
          }
        >
          <SectionSlide key={tab} direction={tab === 'played' ? 1 : -1}>
            {tab === 'upcoming' ? (
              <>
                <TabAction
                  label="Organiser un match"
                  hint="Un match à jouer contre une autre équipe"
                  onPress={() => router.push('/challenge')}
                />
                {received.length > 0 ? (
                  <ScrollAnchor id={anchors.challenges}>
                    <ChallengesReceived challenges={received} />
                  </ScrollAnchor>
                ) : null}
                {nextInvitations.length > 0 ? (
                  <ScrollAnchor id={anchors.matchInvitations}>
                    <MatchInvitations invitations={nextInvitations} />
                  </ScrollAnchor>
                ) : null}
                {matches.isPending ? (
                  <MatchesLoading />
                ) : matches.isError ? (
                  <MatchesError />
                ) : upcoming.length > 0 ? (
                  <View className="gap-3">
                    <SectionTitle>
                      {upcoming.length > 1 ? 'Prochains matchs' : 'Prochain match'}
                    </SectionTitle>
                    <EqualGrid columns={wide ? 2 : 1}>
                      {upcoming.map((match) => (
                        <MatchCard key={match.id} match={match} />
                      ))}
                    </EqualGrid>
                  </View>
                ) : received.length + nextInvitations.length + sent.length > 0 ? null : (
                  <Notice
                    tone="info"
                    message="Aucun match prévu. Organise-en un contre une autre équipe : si elle accepte, le match s’affiche ici jusqu’au coup d’envoi."
                  />
                )}
                {sent.length > 0 ? <ChallengesSent challenges={sent} /> : null}
              </>
            ) : (
              <>
                {/* A draft already says "Reprendre" above the tabs. */}
                {draft.data ? null : (
                  <TabAction
                    label="Ajouter un match joué"
                    hint="Un match qui a déjà eu lieu : le score, les stats, puis les notes"
                    onPress={() => router.push('/new-match')}
                  />
                )}
                {(requests.data?.length ?? 0) > 0 ? (
                  <ScrollAnchor id={anchors.opponentRequests}>
                    <OpponentRequests />
                  </ScrollAnchor>
                ) : null}
                {(contests.data?.length ?? 0) > 0 ? (
                  <ScrollAnchor id="score-contests">
                    <ScoreContests />
                  </ScrollAnchor>
                ) : null}
                {playedInvitations.length > 0 ? (
                  <ScrollAnchor id={anchors.matchInvitations}>
                    <MatchInvitations invitations={playedInvitations} played />
                  </ScrollAnchor>
                ) : null}
                {matches.isPending ? (
                  <MatchesLoading />
                ) : matches.isError ? (
                  <MatchesError />
                ) : (
                  <PlayedMatches matches={played} />
                )}
              </>
            )}
          </SectionSlide>
        </SectionStage>
      )}
    </Screen>
  );
}

function MatchesLoading() {
  const { colors } = useTheme();
  return <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement des matchs" />;
}

function MatchesError() {
  return (
    <Notice tone="error" message="Tes matchs n’ont pas pu être chargés. Réessaie plus tard." />
  );
}

/**
 * The action of a tab of "Mes matchs" (#352), with what it is for under it on a phone and next
 * to it on a wide window.
 */
function TabAction({ label, hint, onPress }: { label: string; hint: string; onPress: () => void }) {
  const wide = useWideLayout();
  return (
    <View className={wide ? 'flex-row items-center gap-4 self-start' : 'gap-1.5'}>
      <Button label={label} onPress={onPress} />
      <Text className={`font-body text-sm text-ink-muted ${wide ? '' : 'text-center'}`}>
        {hint}
      </Text>
    </View>
  );
}
