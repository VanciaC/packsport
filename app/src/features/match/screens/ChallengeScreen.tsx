import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { CenterField } from '@/features/center';
import { useSport } from '@/features/sport';
import { useMyTeams, useSendChallenge, useTeamsByHandle } from '@/features/team';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  PageHeader,
  Button,
  Columns,
  Crest,
  Notice,
  Panel,
  Screen,
  Segmented,
  TextField,
  Title,
} from '@/shared/ui';

import {
  challengeProblem,
  challengeRequest,
  freshChallenge,
  type ChallengeForm,
} from '../model/challenge';
import { LOCATION_MAX } from '../model/newMatch';

/**
 * "Défier une équipe" (US-53): one of my teams invites another team to a match to come. The other
 * team is found by a full handle, its own ("Les Bleus#X4K") or one of its players'
 * ("Hugo#K7Q"), never by a part of its name. Any of its members accepts or declines; accepting
 * creates the match with both line-ups, completed until kickoff.
 */
export function ChallengeScreen() {
  const { colors } = useTheme();
  const { team } = useLocalSearchParams<{ team?: string }>();
  const teams = useMyTeams();
  const sport = useSport(DEFAULT_SPORT);
  const send = useSendChallenge();
  const [form, setForm] = useState<ChallengeForm>(() =>
    freshChallenge(team ?? null, sport.data?.playersPerSide ?? 5),
  );
  const [query, setQuery] = useState('');
  const found = useTeamsByHandle(query);
  const mine = teams.data ?? [];
  // My only team is picked for me.
  const teamId = form.teamId ?? (mine.length === 1 ? (mine[0].id ?? null) : null);
  const current = { ...form, teamId };
  const problem = challengeProblem(current);
  const formats = sport.data?.formats ?? [5];
  const set = (change: Partial<ChallengeForm>) => {
    send.reset();
    setForm((previous) => ({ ...previous, ...change }));
  };

  async function submit() {
    if (problem || !teamId) return;
    const error = await send.mutateAsync({ teamId, body: challengeRequest(current) });
    if (error === null) router.navigate('/matches');
  }

  const header = (
    // PageHeader: the title wraps instead of running off a phone's screen.
    <PageHeader leading={<BackButton fallback="/matches" />} action={<MyAvatarLink />}>
      <Title subtitle="Un match à venir contre une autre équipe">Défier une équipe</Title>
    </PageHeader>
  );

  if (teams.isPending) {
    return (
      <Screen insideTabs>
        {header}
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement de tes équipes" />
      </Screen>
    );
  }
  if (mine.length === 0) {
    return (
      <Screen insideTabs>
        {header}
        <Notice
          tone="info"
          message="Pour défier une équipe, il te faut d’abord la tienne."
          action={
            <Button label="Mes équipes" size="sm" onPress={() => router.navigate('/teams')} />
          }
        />
      </Screen>
    );
  }

  const results = (found.data ?? []).filter((candidate) => candidate.id !== teamId);

  return (
    <Screen insideTabs>
      {header}
      <Columns>
        <>
          {mine.length > 1 ? (
            <Panel title="Ton équipe">
              <View className="flex-row flex-wrap gap-2">
                {mine.map((own) => (
                  <Choice
                    key={own.id}
                    label={own.name ?? ''}
                    selected={teamId === own.id}
                    onPress={() => set({ teamId: own.id ?? null })}
                  />
                ))}
              </View>
            </Panel>
          ) : null}

          <Panel title="L’équipe adverse" hint="Par son identifiant, ou celui d’un de ses joueurs">
            {form.opponent ? (
              <View className="flex-row items-center gap-3 rounded-xl border-2 border-brand bg-raised px-3 py-2">
                <Crest
                  name={form.opponent.name}
                  uri={apiUrl(form.opponent.crestUrl)}
                  color={form.opponent.color}
                  size={40}
                />
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
                    {form.opponent.name}
                  </Text>
                  <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                    @{form.opponent.handle}
                  </Text>
                </View>
                <Button
                  label="Changer"
                  variant="secondary"
                  size="sm"
                  onPress={() => set({ opponent: null })}
                />
              </View>
            ) : (
              <>
                <TextField
                  label="Identifiant d’une équipe ou d’un joueur"
                  hint="Complet, avec le # : Les Bleus#X4K ou Hugo#K7Q."
                  value={query}
                  onChangeText={setQuery}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {found.handle && found.isPending ? (
                  <ActivityIndicator color={colors.brand} accessibilityLabel="Recherche" />
                ) : null}
                {found.handle && found.data && results.length === 0 ? (
                  <Text className="font-body text-sm text-ink-muted">
                    Aucune équipe pour {found.handle}.
                  </Text>
                ) : null}
                {results.map((candidate) => (
                  <Pressable
                    key={candidate.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Défier ${candidate.handle}`}
                    onPress={() => {
                      set({
                        opponent: {
                          id: candidate.id ?? '',
                          name: candidate.name ?? '',
                          handle: candidate.handle ?? '',
                          crestUrl: candidate.crestUrl ?? null,
                          color: candidate.color ?? null,
                        },
                      });
                      setQuery('');
                    }}
                    className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2 active:border-brand active:bg-raised"
                  >
                    <Crest
                      name={candidate.name ?? ''}
                      uri={apiUrl(candidate.crestUrl)}
                      color={candidate.color}
                      size={40}
                    />
                    <View className="min-w-0 flex-1">
                      <Text numberOfLines={1} className="font-body-semibold text-sm text-ink">
                        {candidate.name}
                      </Text>
                      <Text numberOfLines={1} className="font-body text-xs text-ink-muted">
                        @{candidate.handle} · {candidate.memberCount ?? 0} membre
                        {(candidate.memberCount ?? 0) > 1 ? 's' : ''}
                      </Text>
                    </View>
                    <Text className="font-body-bold text-sm text-brand">Choisir</Text>
                  </Pressable>
                ))}
              </>
            )}
          </Panel>
        </>
        <>
          <Panel title="Le match">
            <View className="flex-row gap-3">
              <View className="flex-1">
                <TextField
                  label="Date"
                  hint="JJ/MM/AAAA"
                  value={form.date}
                  onChangeText={(date) => set({ date })}
                  inputMode="numeric"
                />
              </View>
              <View className="w-28">
                <TextField
                  label="Heure"
                  hint="HH:MM"
                  value={form.time}
                  onChangeText={(time) => set({ time })}
                  inputMode="numeric"
                />
              </View>
            </View>
            <CenterField
              location={form.location}
              center={form.center}
              maxLength={LOCATION_MAX}
              onChange={set}
            />
            <View className="gap-2">
              <Text className="font-body-semibold text-sm text-ink-muted">Format</Text>
              <Segmented
                label="Format"
                options={formats.map((size) => ({
                  value: String(size),
                  label: `${size} c. ${size}`,
                }))}
                value={String(form.playersPerSide)}
                onChange={(size) => set({ playersPerSide: Number(size) })}
              />
            </View>
          </Panel>
          <View className="gap-3">
            <Text className="font-body text-sm text-ink-muted">
              N’importe quel membre de l’équipe adverse peut accepter. Le match est alors créé avec
              les deux équipes, et chacun complète son côté jusqu’au coup d’envoi.
            </Text>
            {send.data ? <Notice tone="error" message={send.data} /> : null}
            {problem ? (
              <Text className="font-body-semibold text-sm text-ink-muted">{problem}</Text>
            ) : null}
            <Button
              label="Envoyer le défi"
              onPress={submit}
              loading={send.isPending}
              disabled={problem !== null}
            />
          </View>
        </>
      </Columns>
    </Screen>
  );
}

/** One of my teams, to challenge with. */
function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      className={`rounded-full border-2 px-3 py-1.5 active:opacity-70 ${
        selected ? 'border-brand bg-brand' : 'border-line bg-canvas'
      }`}
    >
      <Text
        numberOfLines={1}
        className={`font-body-semibold text-sm ${selected ? 'text-on-brand' : 'text-ink'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
