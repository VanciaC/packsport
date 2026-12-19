import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { CenterField } from '@/features/center';
import { useSport } from '@/features/sport';
import { useMyTeams, useSendChallenge } from '@/features/team';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  PageHeader,
  Button,
  Columns,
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
import { OpponentTeamPicker } from '../components/OpponentTeamPicker';
import { LOCATION_MAX } from '../model/newMatch';
import { maskDate, maskTime } from '../model/dateTimeMask';

/**
 * "Organiser un match" ("Défier une équipe" before #352; US-53): one of my teams invites another team to a match to come. The other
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
      <Title subtitle="Un match à jouer contre une autre équipe">Organiser un match</Title>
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
          message="Pour organiser un match contre une autre équipe, il te faut d’abord la tienne."
          action={
            <Button label="Mes équipes" size="sm" onPress={() => router.navigate('/teams')} />
          }
        />
      </Screen>
    );
  }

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
            <OpponentTeamPicker
              value={form.opponent}
              onChange={(opponent) => set({ opponent })}
              excluded={new Set(teamId ? [teamId] : [])}
              pickLabel="Défier"
            />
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
                  onChangeText={(date) => set({ date: maskDate(date, form.date) })}
                  maxLength={10}
                  inputMode="numeric"
                />
              </View>
              <View className="w-28">
                <TextField
                  label="Heure"
                  hint="HH:MM"
                  value={form.time}
                  onChangeText={(time) => set({ time: maskTime(time, form.time) })}
                  maxLength={5}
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
      aria-checked={selected}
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
