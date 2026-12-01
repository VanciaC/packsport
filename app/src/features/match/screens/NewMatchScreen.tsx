import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { useMe } from '@/features/account';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { Button, Columns, Notice, Panel, Screen, Segmented, TextField, Title } from '@/shared/ui';

import { useCreateMatch } from '../api/useMyMatches';
import { SidePicker } from '../components/SidePicker';
import {
  formatDay,
  LOCATION_MAX,
  newMatchProblem,
  newMatchRequest,
  type NewMatchForm,
  type SideDraft,
} from '../model/newMatch';

const EMPTY: SideDraft = { players: [], guests: [] };

/**
 * "Nouveau match" (US-13, US-14, #32 #33): when and where, the format, then who played on each
 * side, players of the app or guests. The rules of the API are checked while filling (side
 * sizes, nobody on both sides), so "Créer le match" is only active once it would be accepted.
 * The player starts in side A: they can take themselves out if they only organised.
 */
export function NewMatchScreen() {
  const me = useMe();
  const sport = useSport(DEFAULT_SPORT);
  const create = useCreateMatch();
  const formats = sport.data?.formats ?? [5];
  const maxSubstitutes = sport.data?.maxSubstitutes ?? 0;

  const [form, setForm] = useState<NewMatchForm>(() => ({
    date: formatDay(new Date()),
    time: '19:00',
    location: '',
    playersPerSide: sport.data?.playersPerSide ?? 5,
    sideA: me.data?.playerId
      ? {
          players: [
            {
              id: me.data.playerId,
              displayName: me.data.displayName ?? '',
              photoUrl: me.data.photoUrl,
            },
          ],
          guests: [],
        }
      : EMPTY,
    sideB: EMPTY,
  }));
  const set = (change: Partial<NewMatchForm>) => {
    create.reset();
    setForm((current) => ({ ...current, ...change }));
  };

  const problem = newMatchProblem(form, maxSubstitutes);
  const maxPlayers = form.playersPerSide + maxSubstitutes;
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

  async function submit() {
    if (problem) return;
    let error: string | null;
    try {
      error = await create.mutateAsync(newMatchRequest(form, DEFAULT_SPORT));
    } catch {
      error = 'Pas de connexion au serveur. Réessaie.';
    }
    if (error === null) router.replace('/matches');
  }

  return (
    <Screen insideTabs>
      <Title subtitle="Quand, où, et qui a joué">Nouveau match</Title>
      <Columns>
        <>
          <Panel title="Le match">
            <View className="flex-row gap-2">
              <Button
                label="Aujourd’hui"
                variant="secondary"
                size="sm"
                onPress={() => set({ date: formatDay(today) })}
              />
              <Button
                label="Hier"
                variant="secondary"
                size="sm"
                onPress={() => set({ date: formatDay(yesterday) })}
              />
            </View>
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
            <TextField
              label="Lieu"
              hint="Le centre ou le terrain, en texte libre pour l’instant."
              value={form.location}
              maxLength={LOCATION_MAX}
              onChangeText={(location) => set({ location })}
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
              <Text className="font-body text-xs text-ink-muted">
                {maxSubstitutes > 0
                  ? `Jusqu’à ${maxSubstitutes} remplaçants par équipe.`
                  : 'Sans remplaçants.'}
              </Text>
            </View>
          </Panel>
          <View className="gap-3">
            {create.data ? <Notice tone="error" message={create.data} /> : null}
            {problem ? (
              <Text className="font-body-semibold text-sm text-ink-muted">{problem}</Text>
            ) : null}
            <Button
              label="Créer le match"
              onPress={submit}
              loading={create.isPending}
              disabled={problem !== null}
            />
            <Button label="Annuler" variant="secondary" onPress={() => router.back()} />
          </View>
        </>
        <>
          <SidePicker
            title="Équipe A"
            side={form.sideA}
            onChange={(sideA) => set({ sideA })}
            taken={new Set(form.sideB.players.map((player) => player.id))}
            playersPerSide={form.playersPerSide}
            maxPlayers={maxPlayers}
          />
          <SidePicker
            title="Équipe B"
            side={form.sideB}
            onChange={(sideB) => set({ sideB })}
            taken={new Set(form.sideA.players.map((player) => player.id))}
            playersPerSide={form.playersPerSide}
            maxPlayers={maxPlayers}
          />
        </>
      </Columns>
    </Screen>
  );
}
