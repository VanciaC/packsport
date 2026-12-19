import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { CenterField } from '@/features/center';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  PageHeader,
  BackButton,
  goBack,
  Icon,
  Button,
  Columns,
  Notice,
  Panel,
  Screen,
  Segmented,
  TextField,
  Title,
  useDebouncedValue,
  useWideLayout,
} from '@/shared/ui';

import { useMatchDraft, useWriteMatchDraft } from '../api/useMatchDraft';
import { useCreateMatch, useMyMatches } from '../api/useMyMatches';
import { ValidationNote } from '../components/ValidationNote';
import { SidePicker } from '../components/SidePicker';
import { isWorthKeeping, type MatchDraft } from '../model/draft';
import { matchWhen } from '../model/matchDisplay';
import { latestPlayed, replayForm } from '../model/replay';
import {
  formatDay,
  LOCATION_MAX,
  newMatchProblem,
  newMatchRequest,
  type NewMatchForm,
  type SideDraft,
} from '../model/newMatch';
import { maskDate, maskTime } from '../model/dateTimeMask';

const EMPTY: SideDraft = { players: [], guests: [] };

/**
 * "Ajouter un match joué" ("Enregistrer un match" before #352; US-13, US-14, #32 #33): when and where, the format, then who played on each
 * side, players of the app or guests. The rules of the API are checked while filling (side
 * sizes, nobody on both sides), so "Ajouter le match" is only active once it would be accepted.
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
        <Title subtitle="Un match qui a déjà eu lieu : quand, où, qui a joué">
          Ajouter un match joué
        </Title>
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
    center: null,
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
  const { colors } = useTheme();
  const sport = useSport(DEFAULT_SPORT);
  const create = useCreateMatch();
  const write = useWriteMatchDraft(playerId);
  const formats = sport.data?.formats ?? [5];
  const maxSubstitutes = sport.data?.maxSubstitutes ?? 0;
  const [fresh] = useState(() => freshForm(me, sport.data?.playersPerSide ?? 5));
  const [form, setForm] = useState<NewMatchForm>(() => draft?.form ?? fresh);
  const wide = useWideLayout();
  // #269: two kinds of match. Only the verification differs; the official one comes with #271.
  const [kind, setKind] = useState<MatchKind>('leisure');
  // The draft this form was opened from, shown in the banner until it is deleted.
  const [resumed, setResumed] = useState<MatchDraft | null>(draft);
  const created = useRef(false);
  // #351: my latest match, to play again with the same players; hidden once used.
  const last = latestPlayed(useMyMatches().data ?? []);
  const [replayed, setReplayed] = useState(false);
  const replay = () => {
    if (!last) return;
    create.reset();
    setForm((current) => replayForm(last, { ...fresh, date: current.date }));
    setReplayed(true);
  };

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

  // Under the match on a wide window, after the two sides on a phone.
  const actions = (
    <View className="gap-3">
      {/* Before the button that creates it (#45): what can change afterwards, and until when. */}
      <ValidationNote stage="new" />
      {create.data ? <Notice tone="error" message={create.data} /> : null}
      {problem ? (
        <Text className="font-body-semibold text-sm text-ink-muted">{problem}</Text>
      ) : null}
      <Button
        label="Ajouter le match"
        onPress={submit}
        loading={create.isPending}
        disabled={problem !== null}
      />
      <Button label="Annuler" variant="secondary" onPress={() => goBack('/matches')} />
      {write.data && !resumed ? (
        <Text className="font-body text-xs text-ink-muted">
          Brouillon enregistré sur cet appareil : tu peux quitter la page et revenir.
        </Text>
      ) : null}
    </View>
  );

  return (
    <Screen insideTabs>
      <PageHeader leading={<BackButton fallback="/matches" />} action={<MyAvatarLink />}>
        <Title subtitle="Un match qui a déjà eu lieu : quand, où, qui a joué">
          Ajouter un match joué
        </Title>
      </PageHeader>
      <Segmented
        label="Type de match"
        options={[
          { value: 'leisure', label: 'Loisir' },
          { value: 'official', label: 'Officiel' },
        ]}
        value={kind}
        onChange={setKind}
      />
      <KindNote kind={kind} />
      {kind === 'official' ? null : resumed ? (
        <View className="flex-row flex-wrap items-center gap-3 rounded-2xl border border-brand bg-raised px-4 py-3">
          <Text className="min-w-[200px] flex-1 font-body-semibold text-sm text-ink">
            Brouillon repris, enregistré le {SAVED_AT.format(new Date(resumed.savedAt))}. Il est
            gardé 3 jours sur cet appareil.
          </Text>
          <Button label="Supprimer le brouillon" variant="danger" size="sm" onPress={dropDraft} />
        </View>
      ) : null}
      {kind === 'official' || !last || replayed ? null : (
        <View className="flex-row flex-wrap items-center gap-3 rounded-2xl border border-dashed border-brand px-4 py-3">
          <Icon name="undo" size={20} color={colors.brand} />
          <View className="min-w-[200px] flex-1 gap-0.5">
            <Text className="font-body-bold text-sm text-ink">
              Les mêmes que la dernière fois ?
            </Text>
            <Text className="font-body text-xs leading-4 text-ink-muted">
              {`Les joueurs, le lieu et le format du match du ${matchWhen(last.playedAt)}. Tu choisis la date, et tout reste modifiable.`}
            </Text>
          </View>
          <Button label="Rejouer avec la même équipe" size="sm" onPress={replay} />
        </View>
      )}
      {kind === 'official' ? null : (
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
                <Text className="font-body text-xs text-ink-muted">
                  {maxSubstitutes > 0
                    ? `Jusqu’à ${maxSubstitutes} remplaçants par équipe.`
                    : 'Sans remplaçants.'}
                </Text>
              </View>
            </Panel>
            {wide ? actions : null}
          </>
          <>
            <SidePicker
              // #351: drawn again after a replay, which may pick the opponent team.
              key={`a-${replayed}`}
              title="Ton équipe"
              defaultName="Équipe A"
              meId={playerId}
              side={form.sideA}
              onChange={(sideA) => set({ sideA })}
              taken={new Set(form.sideB.players.map((player) => player.id))}
              playersPerSide={form.playersPerSide}
              maxPlayers={maxPlayers}
            />
            <SidePicker
              // #351: drawn again after a replay, which may pick the opponent team.
              key={`b-${replayed}`}
              title="Adversaire"
              defaultName="Équipe B"
              meId={playerId}
              withMyTeams={false}
              side={form.sideB}
              onChange={(sideB) => set({ sideB })}
              taken={new Set(form.sideA.players.map((player) => player.id))}
              playersPerSide={form.playersPerSide}
              maxPlayers={maxPlayers}
            />
            {/* On a phone the columns stack: the buttons come last, once both sides are filled. */}
            {wide ? null : actions}
          </>
        </Columns>
      )}
    </Screen>
  );
}

type MatchKind = 'leisure' | 'official';

/**
 * What a kind of match means (#269), under the tabs: the score, the stats, the ratings and the
 * vote work the same in both; only who confirms the result, and where it counts, differ.
 */
function KindNote({ kind }: { kind: MatchKind }) {
  const { colors } = useTheme();
  const leisure = kind === 'leisure';
  return (
    <View className="gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
      <View className="flex-row gap-3">
        <Icon name={leisure ? 'team' : 'shield'} size={22} color={colors.brand} />
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-display-bold text-base uppercase text-ink">
            {leisure
              ? 'Entre potes ou contre une équipe'
              : 'Deux équipes de l’app, résultat certifié'}
          </Text>
          <Text className="font-body text-sm leading-5 text-ink-muted">
            {leisure
              ? 'Chaque côté est une de tes équipes ou composé à la main, sous le nom que tu veux. C’est toi qui confirmes le résultat en validant le match : les notes s’ouvrent à ce moment-là.'
              : 'Ton équipe contre une autre équipe de l’app, trouvée par son code. Les capitaines ou responsables des deux équipes valident la composition et le score : le match porte le badge « Officiel » et compte pour la saison de l’équipe.'}
          </Text>
        </View>
      </View>
      <Text className="font-body text-xs leading-4 text-ink-muted">
        Dans les deux cas, score, stats, notes et homme du match fonctionnent pareil : seule la
        vérification change.
      </Text>
      {leisure ? null : (
        <View className="flex-row flex-wrap items-center gap-2 rounded-xl bg-raised px-3 py-2">
          <Text className="rounded-full bg-brand px-2 font-body-bold text-[10px] uppercase leading-5 tracking-widest text-on-brand">
            Bientôt
          </Text>
          <Text className="min-w-[200px] flex-1 font-body text-sm text-ink">
            Les matchs officiels arrivent. En attendant, enregistre-le en Loisir, ou prépare le
            prochain avec « Organiser un match ».
          </Text>
        </View>
      )}
    </View>
  );
}
