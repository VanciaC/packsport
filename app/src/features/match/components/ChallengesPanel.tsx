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
import { Button, Crest, Panel, useErrorToast, useWideLayout } from '@/shared/ui';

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
  const wide = useWideLayout();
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
          {/* #289: a cross on a phone, as for every request. */}
          <Button
            label="Refuser"
            accessibilityLabel={`Refuser le défi de ${challenge.challenger?.name ?? ''}`}
            icon={wide ? undefined : 'close'}
            iconOnly={!wide}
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
  const wide = useWideLayout();
  const crest = (team: Challenge['challenger']) => (
    <Crest
      name={team?.name ?? ''}
      uri={apiUrl(team?.crestUrl)}
      color={team?.color}
      size={wide ? 36 : 28}
    />
  );
  return (
    // #289: the buttons beside the text when they fit, else under it on the right; on a phone the
    // crests overlap, without "VS" (the title says "défie" or "contre"), to leave the text room.
    <View className="flex-row flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-canvas px-3 py-2">
      <View style={{ flexBasis: 200, flexGrow: 1 }} className="min-w-0 flex-row items-center gap-3">
        {/* #175: both teams' crests, face to face. */}
        <View className="flex-row items-center">
          {crest(challenge.challenger)}
          {wide ? <Text className="mx-1 font-display-bold text-xs text-ink-muted">VS</Text> : null}
          <View style={wide ? undefined : { marginLeft: -8 }}>{crest(challenge.challenged)}</View>
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-body-semibold text-sm leading-5 text-ink">{title}</Text>
          <Text className="font-body text-xs text-ink-muted">
            {matchWhen(challenge.playedAt)}
            {challenge.location ? ` · ${challenge.location}` : ''} · {challenge.playersPerSide} c.{' '}
            {challenge.playersPerSide}
          </Text>
          {detail ? <Text className="font-body text-xs text-ink-muted">{detail}</Text> : null}
        </View>
      </View>
      <View className="ml-auto flex-row gap-2">{children}</View>
    </View>
  );
}
