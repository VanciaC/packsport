import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { Text, View } from 'react-native';

import {
  useAcceptChallenge,
  useChallenges,
  useDeclineChallenge,
  type Challenge,
} from '@/features/team';
import { apiUrl } from '@/shared/config';
import {
  Button,
  Crest,
  DeclineButton,
  Panel,
  RequestCard,
  RequestSubject,
  useErrorToast,
  useWideLayout,
} from '@/shared/ui';

import { challengeBadge, sentStatusText } from '../model/challenge';
import { matchWhen } from '../model/matchDisplay';

/**
 * The challenges between teams (US-53). Received: another team challenges one of mine, and any of
 * its members accepts (the match is created, and opens) or declines. With `showSent`, also the
 * challenges my teams sent and what became of them. Nothing when there are none.
 */
export function ChallengesPanel({ showSent = false }: { showSent?: boolean }) {
  const challenges = useChallenges();
  const accept = useAcceptChallenge();
  const decline = useDeclineChallenge();
  const setError = useErrorToast();
  const received = challenges.data?.received ?? [];
  const sent = showSent ? (challenges.data?.sent ?? []) : [];
  if (received.length === 0 && sent.length === 0) return null;
  const busy = accept.isPending || decline.isPending;

  const onAccept = async (id: string) => {
    const result = await accept.mutateAsync(id);
    if ('matchId' in result) {
      setError(null);
      router.push({ pathname: '/match', params: { id: result.matchId } });
    } else {
      setError(result.error);
    }
  };

  return (
    <Panel title="Défis" hint="Entre équipes, pour un match à venir">
      {received.map((challenge) => (
        <Row
          key={challenge.id}
          challenge={challenge}
          received
          title={`${challenge.challenger?.name} défie ${challenge.challenged?.name}`}
          detail={challenge.sentByName ? `Envoyé par ${challenge.sentByName}` : null}
          decline={
            <DeclineButton
              label="Refuser"
              accessibilityLabel={`Refuser le défi de ${challenge.challenger?.name ?? ''}`}
              disabled={busy}
              onPress={async () => setError(await decline.mutateAsync(challenge.id!))}
            />
          }
          action={
            <Button
              label="Accepter"
              size="sm"
              disabled={busy}
              onPress={() => onAccept(challenge.id!)}
            />
          }
        />
      ))}
      {sent.map((challenge) => (
        <Row
          key={challenge.id}
          challenge={challenge}
          received={false}
          title={`${challenge.challenger?.name} contre ${challenge.challenged?.name}`}
          detail={sentStatusText(challenge.status, challenge.challenged?.name ?? 'L’équipe')}
          action={
            challenge.status === 'PENDING' ? (
              <Button
                label="Annuler"
                variant="secondary"
                size="sm"
                disabled={busy}
                onPress={async () => setError(await decline.mutateAsync(challenge.id!))}
              />
            ) : challenge.status === 'ACCEPTED' && challenge.matchId ? (
              <Button
                label="Voir le match"
                size="sm"
                onPress={() =>
                  router.push({ pathname: '/match', params: { id: challenge.matchId! } })
                }
              />
            ) : null
          }
        />
      ))}
    </Panel>
  );
}

/**
 * One challenge, as every request (#303): where it stands and when on top, the two teams, then
 * the answers. On a phone a face-off, both crests around "VS" with the names under them; on a
 * wide window both crests side by side before the title.
 */
function Row({
  challenge,
  received,
  title,
  detail,
  decline,
  action,
}: {
  challenge: Challenge;
  /** Received by my team, to answer; else sent by it. */
  received: boolean;
  title: string;
  detail: string | null;
  decline?: ReactNode;
  action?: ReactNode;
}) {
  const wide = useWideLayout();
  const badge = challengeBadge(challenge.status, received);
  const crest = (team: Challenge['challenger'], size: number) => (
    <Crest name={team?.name ?? ''} uri={apiUrl(team?.crestUrl)} color={team?.color} size={size} />
  );
  // "5 c. 5" never split across two lines.
  const format = `${challenge.playersPerSide}\u00a0c.\u00a0${challenge.playersPerSide}`;
  const where = `${challenge.location ? `${challenge.location} · ` : ''}${format}`;
  const side = (team: Challenge['challenger']) => (
    <View className="min-w-0 flex-1 items-center gap-1.5">
      {crest(team, 48)}
      <Text className="text-center font-display-bold text-base uppercase leading-5 text-ink">
        {team?.name}
      </Text>
    </View>
  );

  return (
    <RequestCard
      accessibilityLabel={title}
      tag={badge.label}
      tone={badge.tone}
      aside={matchWhen(challenge.playedAt)}
      decline={decline}
      action={action ?? undefined}
    >
      {wide ? (
        <RequestSubject
          picture={
            // #175: both teams' crests, face to face.
            <View className="flex-row items-center">
              {crest(challenge.challenger, 40)}
              <Text className="mx-1 font-display-bold text-xs text-ink-muted">VS</Text>
              {crest(challenge.challenged, 40)}
            </View>
          }
          title={title}
          detail={detail ? `${where} · ${detail}` : where}
        />
      ) : (
        <>
          <View className="flex-row items-start gap-2">
            {side(challenge.challenger)}
            <View style={{ height: 48 }} className="justify-center">
              <Text
                style={{ transform: [{ skewX: '-12deg' }] }}
                className="rounded-md bg-brand px-2 font-display-bold text-base leading-6 text-on-brand"
              >
                VS
              </Text>
            </View>
            {side(challenge.challenged)}
          </View>
          <View className="items-center gap-0.5">
            <Text className="text-center font-body text-xs text-ink-muted">{where}</Text>
            {detail ? (
              <Text className="text-center font-body text-xs text-ink-muted">{detail}</Text>
            ) : null}
          </View>
        </>
      )}
    </RequestCard>
  );
}
