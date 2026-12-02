import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import {
  useAcceptChallenge,
  useChallenges,
  useDeclineChallenge,
  type Challenge,
} from '@/features/team';
import { Button, Notice, Panel } from '@/shared/ui';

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
  const [error, setError] = useState<string | null>(null);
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
      {error ? <Notice tone="error" message={error} /> : null}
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
