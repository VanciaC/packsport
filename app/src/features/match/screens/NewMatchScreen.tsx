import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { useMe } from '@/features/account';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  Button,
  Columns,
  Notice,
  Panel,
  Screen,
  Segmented,
  TextField,
  Title,
  useDebouncedValue,
} from '@/shared/ui';

import { useMatchDraft, useWriteMatchDraft } from '../api/useMatchDraft';
import { useCreateMatch } from '../api/useMyMatches';
import { ValidationNote } from '../components/ValidationNote';
import { SidePicker } from '../components/SidePicker';
import { isWorthKeeping, type MatchDraft } from '../model/draft';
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
 * "Enregistrer un match" (US-13, US-14, #32 #33): when and where, the format, then who played on each
 * side, players of the app or guests. The rules of the API are checked while filling (side
 * sizes, nobody on both sides), so "Enregistrer le match" is only active once it would be accepted.
 * The player starts in side A: they can take themselves out if they only organised.
 *
 * The form is kept as a draft on the device while it is filled (#153): leaving the page loses
 * nothing, and it opens again where the player left it, for 3 days.
 */
export function NewMatchScreen() {
  const { colors } = useTheme();
  const me = useMe();
  const draft = useMatchDraft(me.data?.playerId);
  if (me.isPending || draft.isPending) {
    return (
      <Screen insideTabs>
        <Title subtitle="Un match déjà joué : quand, où, qui a joué">Enregistrer un match</Title>
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
      </Screen>
    );
  }
  return <Form playerId={me.data?.playerId} me={me.data} draft={draft.data ?? null} />;
}

type Me = ReturnType<typeof useMe>['data'];

/** A new form: today, 19:00, the sport's default format, the player alone in side A. */
function freshForm(me: Me, playersPerSide: number): NewMatchForm {
  return {
    date: formatDay(new Date()),
    time: '19:00',
    location: '',
    playersPerSide,
    sideA: me?.playerId
      ? {
          players: [{ id: me.playerId, displayName: me.displayName ?? '', photoUrl: me.photoUrl }],
          guests: [],
        }
      : EMPTY,
    sideB: EMPTY,
  };
}

const SAVED_AT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function Form({
  playerId,
  me,
  draft,
}: {
  playerId: string | undefined;
  me: Me;
  draft: MatchDraft | null;
}) {
  const sport = useSport(DEFAULT_SPORT);
  const create = useCreateMatch();
  const write = useWriteMatchDraft(playerId);
  const formats = sport.data?.formats ?? [5];
  const maxSubstitutes = sport.data?.maxSubstitutes ?? 0;
  const [fresh] = useState(() => freshForm(me, sport.data?.playersPerSide ?? 5));
  const [form, setForm] = useState<NewMatchForm>(() => draft?.form ?? fresh);
  // The draft this form was opened from, shown in the banner until it is deleted.
  const [resumed, setResumed] = useState<MatchDraft | null>(draft);
  const created = useRef(false);

  // Saved half a second after the last change; a form only opened is not kept.
  const settled = useDebouncedValue(form, 500);
  const { mutate: writeDraft } = write;
  useEffect(() => {
    if (created.current) return;
    if (isWorthKeeping(settled, fresh)) writeDraft(settled);
  }, [settled, fresh, writeDraft]);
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
    if (error === null) {
      created.current = true;
      write.mutate(null);
      router.replace('/matches');
    }
  }

  const dropDraft = () => {
    write.mutate(null);
    setResumed(null);
    setForm(fresh);
  };

  return (
    <Screen insideTabs>
      <View className="flex-row items-center gap-3">
        <BackButton label="Retour à mes matchs" onPress={backToMatches} />
        <Title subtitle="Un match déjà joué : quand, où, qui a joué">Enregistrer un match</Title>
      </View>
      {resumed ? (
        <View className="flex-row flex-wrap items-center gap-3 rounded-2xl border border-brand bg-raised px-4 py-3">
          <Text className="min-w-[200px] flex-1 font-body-semibold text-sm text-ink">
            Brouillon repris, enregistré le {SAVED_AT.format(new Date(resumed.savedAt))}. Il est
            gardé 3 jours sur cet appareil.
          </Text>
          <Button label="Supprimer le brouillon" variant="danger" size="sm" onPress={dropDraft} />
        </View>
      ) : null}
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
            {/* Before the button that creates it (#45): what can change afterwards, and until when. */}
            <ValidationNote stage="new" />
            {create.data ? <Notice tone="error" message={create.data} /> : null}
            {problem ? (
              <Text className="font-body-semibold text-sm text-ink-muted">{problem}</Text>
            ) : null}
            <Button
              label="Enregistrer le match"
              onPress={submit}
              loading={create.isPending}
              disabled={problem !== null}
            />
            <Button label="Annuler" variant="secondary" onPress={() => router.back()} />
            {write.data && !resumed ? (
              <Text className="font-body text-xs text-ink-muted">
                Brouillon enregistré sur cet appareil : tu peux quitter la page et revenir.
              </Text>
            ) : null}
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

/**
 * Back to "Mes matchs" (#45). Not router.back(): the pages are sibling tabs, and going back
 * from a tab lands on the first one, the home page.
 */
function backToMatches() {
  router.navigate('/matches');
}
