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
          received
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
          <View className={wide ? '' : 'flex-1'}>
            <Button
              label="Accepter"
              size="sm"
              disabled={busy}
              onPress={() => onAccept(challenge.id!)}
            />
          </View>
        </Row>
      ))}
      {sent.map((challenge) => (
        <Row
          key={challenge.id}
          challenge={challenge}
          received={false}
          title={`${challenge.challenger?.name} contre ${challenge.challenged?.name}`}
          detail={sentStatusText(challenge.status, challenge.challenged?.name ?? 'L’équipe')}
        >
          {challenge.status === 'PENDING' ? (
            <View className={wide ? '' : 'flex-1'}>
              <Button
                label="Annuler"
                variant="secondary"
                size="sm"
                disabled={busy}
                onPress={async () => setError(await decline.mutateAsync(challenge.id!))}
              />
            </View>
          ) : challenge.status === 'ACCEPTED' && challenge.matchId ? (
            <View className={wide ? '' : 'flex-1'}>
              <Button
                label="Voir le match"
                size="sm"
                onPress={() =>
                  router.push({ pathname: '/match', params: { id: challenge.matchId! } })
                }
              />
            </View>
          ) : null}
        </Row>
      ))}
    </Panel>
  );
}

function Row({
  challenge,
  received,
  title,
  detail,
  children,
}: {
  challenge: Challenge;
  /** Received by my team, to answer; else sent by it. */
  received: boolean;
  title: string;
  detail: string | null;
  children: ReactNode;
}) {
  const wide = useWideLayout();
  const crest = (team: Challenge['challenger'], size: number) => (
    <Crest name={team?.name ?? ''} uri={apiUrl(team?.crestUrl)} color={team?.color} size={size} />
  );
  // "5 c. 5" never split across two lines.
  const meta = `${matchWhen(challenge.playedAt)}${challenge.location ? ` · ${challenge.location}` : ''} · ${challenge.playersPerSide}\u00a0c.\u00a0${challenge.playersPerSide}`;

  if (!wide) {
    // #289: on a phone, a face-off: where it stands and when on top, both crests facing each
    // other around "VS" with the names under them, where it is played, then the buttons.
    const badge = challengeBadge(challenge.status, received);
    const side = (team: Challenge['challenger']) => (
      <View className="min-w-0 flex-1 items-center gap-1.5">
        {crest(team, 48)}
        <Text className="text-center font-display-bold text-base uppercase leading-5 text-ink">
          {team?.name}
        </Text>
      </View>
    );
    return (
      <View
        accessibilityLabel={title}
        className="gap-3 overflow-hidden rounded-2xl border border-line bg-canvas p-4"
      >
        <View className="flex-row items-center justify-between gap-2">
          <Text
            className={`rounded-full px-2.5 font-body-bold text-[10px] uppercase leading-5 tracking-wider ${BADGE[badge.tone]}`}
          >
            {badge.label}
          </Text>
          <Text className="font-body-semibold text-xs text-ink-muted">
            {matchWhen(challenge.playedAt)}
          </Text>
        </View>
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
          <Text className="text-center font-body text-xs text-ink-muted">
            {challenge.location ? `${challenge.location} · ` : ''}
            {`${challenge.playersPerSide}\u00a0c.\u00a0${challenge.playersPerSide}`}
          </Text>
          {detail ? (
            <Text className="text-center font-body text-xs text-ink-muted">{detail}</Text>
          ) : null}
        </View>
        <View className="flex-row gap-2">{children}</View>
      </View>
    );
  }
  return (
    <View className="flex-row flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-canvas px-3 py-2">
      <View style={{ flexBasis: 200, flexGrow: 1 }} className="min-w-0 flex-row items-center gap-3">
        {/* #175: both teams' crests, face to face. */}
        <View className="flex-row items-center">
          {crest(challenge.challenger, 36)}
          <Text className="mx-1 font-display-bold text-xs text-ink-muted">VS</Text>
          {crest(challenge.challenged, 36)}
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-body-semibold text-sm leading-5 text-ink">{title}</Text>
          <Text className="font-body text-xs text-ink-muted">{meta}</Text>
          {detail ? <Text className="font-body text-xs text-ink-muted">{detail}</Text> : null}
        </View>
      </View>
      <View className="ml-auto flex-row gap-2">{children}</View>
    </View>
  );
}

/** The badge's colours, by how the challenge stands. */
const BADGE = {
  brand: 'bg-brand text-on-brand',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  muted: 'bg-raised text-ink-muted',
} as const;
