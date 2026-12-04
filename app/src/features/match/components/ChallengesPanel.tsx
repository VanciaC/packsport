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
import { Button, Crest, Panel, useErrorToast } from '@/shared/ui';

import { sentStatusText } from '../model/challenge';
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
          title={`${challenge.challenger?.name} défie ${challenge.challenged?.name}`}
          detail={challenge.sentByName ? `Envoyé par ${challenge.sentByName}` : null}
        >
          <Button
            label="Refuser"
            variant="secondary"
            size="sm"
            disabled={busy}
            onPress={async () => setError(await decline.mutateAsync(challenge.id!))}
          />
          <Button
            label="Accepter"
            size="sm"
            disabled={busy}
            onPress={() => onAccept(challenge.id!)}
          />
        </Row>
      ))}
      {sent.map((challenge) => (
        <Row
          key={challenge.id}
          challenge={challenge}
          title={`${challenge.challenger?.name} contre ${challenge.challenged?.name}`}
          detail={sentStatusText(challenge.status, challenge.challenged?.name ?? 'L’équipe')}
        >
          {challenge.status === 'PENDING' ? (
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
          ) : null}
        </Row>
      ))}
    </Panel>
  );
}

function Row({
  challenge,
  title,
  detail,
  children,
}: {
  challenge: Challenge;
  title: string;
  detail: string | null;
  children: ReactNode;
}) {
  return (
    <View className="flex-row flex-wrap items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2">
      {/* #175: both teams' crests, face to face. */}
      <View className="flex-row items-center">
        <Crest
          name={challenge.challenger?.name ?? ''}
          uri={apiUrl(challenge.challenger?.crestUrl)}
          color={challenge.challenger?.color}
          size={36}
        />
        <Text className="mx-1 font-display-bold text-xs text-ink-muted">VS</Text>
        <Crest
          name={challenge.challenged?.name ?? ''}
          uri={apiUrl(challenge.challenged?.crestUrl)}
          color={challenge.challenged?.color}
          size={36}
        />
      </View>
      <View className="min-w-[180px] flex-1 gap-0.5">
        <Text className="font-body-semibold text-sm text-ink">{title}</Text>
        <Text className="font-body text-xs text-ink-muted">
          {matchWhen(challenge.playedAt)}
          {challenge.location ? ` · ${challenge.location}` : ''} · {challenge.playersPerSide} c.{' '}
          {challenge.playersPerSide}
        </Text>
        {detail ? <Text className="font-body text-xs text-ink-muted">{detail}</Text> : null}
      </View>
      <View className="flex-row gap-2">{children}</View>
    </View>
  );
}
