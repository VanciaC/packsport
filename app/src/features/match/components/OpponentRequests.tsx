import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { useMyTeams } from '@/features/team';
import { apiUrl } from '@/shared/config';
import { ThemeScope, useTheme } from '@/shared/theme';
import {
  Avatar,
  Button,
  ConfirmButton,
  Crest,
  Icon,
  Panel,
  ScoreBox,
  useErrorToast,
  useWideLayout,
} from '@/shared/ui';

import {
  useAnswerOpponentRequest,
  useOpponentRequests,
  type OpponentRequest,
} from '../api/useOpponentRequests';
import { matchWhen, sideLabel, totals } from '../model/matchDisplay';
import { answerByText, tickStatus } from '../model/opponentRequest';

/**
 * #270: the matches a team I captain or manage was put in as the opponent, by its code. Each
 * says who recorded it, against whom, the score; "Cocher qui a joué" opens the team's squad to
 * tick, and "Pas nous" declines. Nothing when there are none.
 */
export function OpponentRequests() {
  const requests = useOpponentRequests();
  const list = requests.data ?? [];
  if (list.length === 0) return null;
  return (
    <Panel title="Matchs à confirmer" hint="Ton équipe a été déclarée comme adversaire">
      {list.map((request) => (
        <RequestCard key={request.match.id} request={request} />
      ))}
    </Panel>
  );
}

function RequestCard({ request }: { request: OpponentRequest }) {
  const { match } = request;
  const answer = useAnswerOpponentRequest();
  const setError = useErrorToast();
  const [ticking, setTicking] = useState(false);
  const wide = useWideLayout();
  const sum = totals(match.score?.periods);
  const mine = match.sideB.name ?? 'Ton équipe';
  const them = sideLabel(match.sideA.name, 'A');

  const decline = async () => {
    setError(await answer.mutateAsync({ matchId: match.id, playerIds: null }));
  };

  return (
    <View className="gap-3 rounded-2xl border border-line bg-canvas p-4">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="rounded-full bg-brand px-2.5 font-body-bold text-[10px] uppercase leading-5 tracking-wider text-on-brand">
          À confirmer
        </Text>
        <Text className="font-body-semibold text-xs text-ink-muted">
          {answerByText(request.answerBy, matchWhen)}
        </Text>
      </View>
      <View className="gap-1.5">
        {[
          { key: 'them', name: them, goals: sum?.a, other: sum?.b, crest: null },
          { key: 'mine', name: mine, goals: sum?.b, other: sum?.a, crest: match.sideB },
        ].map((line) => (
          <View key={line.key} className="flex-row items-center gap-2.5">
            <Crest
              name={line.name}
              uri={apiUrl(line.crest?.crestUrl)}
              color={line.crest?.color}
              size={26}
            />
            <Text
              className={`min-w-0 flex-1 font-display-bold text-base uppercase leading-5 ${
                line.key === 'mine' ? 'text-brand' : 'text-ink'
              }`}
            >
              {line.name}
            </Text>
            {line.goals !== undefined && line.other !== undefined ? (
              <ScoreBox value={line.goals} other={line.other} size="sm" />
            ) : null}
          </View>
        ))}
      </View>
      <Text className="font-body text-xs leading-4 text-ink-muted">
        {matchWhen(match.playedAt)}
        {match.location ? ` · ${match.location}` : ''} · enregistré par{' '}
        {request.createdByName ?? 'un joueur'}
      </Text>
      {/* A phone gives the main action the rest of the row; a wide window keeps both buttons at
          their size, on the right, under the date like the matches' own actions. */}
      <View className={`flex-row gap-2 ${wide ? 'justify-end' : ''}`}>
        <ConfirmButton
          label="Pas nous"
          icon="close"
          variant="secondary"
          size="sm"
          title="Refuser ce match ?"
          message={`${mine} ne sera pas dans ce match : le côté restera composé à la main, et le match « non vérifié ».`}
          confirmLabel="Refuser"
          onConfirm={decline}
        />
        <View className={wide ? '' : 'flex-1'}>
          <Button
            label="Cocher qui a joué"
            size="sm"
            disabled={answer.isPending}
            onPress={() => setTicking(true)}
          />
        </View>
      </View>
      {ticking ? <TickPlayers request={request} onClose={() => setTicking(false)} /> : null}
    </View>
  );
}

/** The team's squad, to tick who played; sending puts them in the match. */
function TickPlayers({ request, onClose }: { request: OpponentRequest; onClose: () => void }) {
  const { colors } = useTheme();
  const { match } = request;
  const teams = useMyTeams();
  const answer = useAnswerOpponentRequest();
  const setError = useErrorToast();
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const team = (teams.data ?? []).find((candidate) => candidate.id === request.teamId);
  const members = team?.members ?? [];
  const status = tickStatus(ticked.size, match.playersPerSide, match.maxSubstitutes);

  const toggle = (id: string) => {
    const next = new Set(ticked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setTicked(next);
  };
  const send = async () => {
    const message = await answer.mutateAsync({ matchId: match.id, playerIds: [...ticked] });
    setError(message);
    if (message === null) {
      onClose();
      router.push({ pathname: '/match', params: { id: match.id } });
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
      <ThemeScope>
        <View className="flex-1 items-center justify-center p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            onPress={onClose}
            className="absolute inset-0 bg-canvas/80"
          />
          <View className="max-h-[90%] w-full max-w-md gap-4 rounded-2xl border-2 border-brand bg-surface p-5">
            <View className="gap-1">
              <Text
                accessibilityRole="header"
                className="font-display-bold text-2xl uppercase text-ink"
              >
                Qui a joué ?
              </Text>
              <Text className="font-body text-sm text-ink-muted">
                Coche les joueurs de {match.sideB.name} présents à ce match. Ceux qui ne sont pas
                sur l’app deviennent des invités.
              </Text>
            </View>
            <ScrollView style={{ flexGrow: 0 }}>
              <View className="gap-1.5">
                {members.map((member) => {
                  const id = member.playerId ?? '';
                  const on = ticked.has(id);
                  return (
                    <Pressable
                      key={id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={member.displayName ?? ''}
                      onPress={() => toggle(id)}
                      className={`flex-row items-center gap-3 rounded-xl border px-3 py-2 ${
                        on ? 'border-brand bg-brand-soft' : 'border-line bg-canvas'
                      }`}
                    >
                      <Avatar
                        name={member.displayName ?? '?'}
                        photoUri={apiUrl(member.photoUrl)}
                        size={30}
                      />
                      <Text className="min-w-0 flex-1 font-body-semibold text-sm text-ink">
                        {member.displayName}
                        {member.guest ? <Text className="text-ink-muted"> · invité</Text> : null}
                      </Text>
                      <View
                        className={`h-6 w-6 items-center justify-center rounded-md border-2 ${
                          on ? 'border-brand bg-brand' : 'border-line'
                        }`}
                      >
                        {on ? (
                          <Icon name="check" size={14} strokeWidth={3} color={colors['on-brand']} />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
            <Text
              className={`font-body-semibold text-sm ${status.ready ? 'text-fair-play' : 'text-ink-muted'}`}
            >
              {status.text}
            </Text>
            <View className="flex-row gap-2">
              <Button label="Annuler" variant="secondary" size="sm" onPress={onClose} />
              <View className="flex-1">
                <Button
                  label="Confirmer le match"
                  size="sm"
                  disabled={!status.ready}
                  loading={answer.isPending}
                  onPress={send}
                />
              </View>
            </View>
          </View>
        </View>
      </ThemeScope>
    </Modal>
  );
}
