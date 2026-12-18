import { useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { positionLabel, positionLook, useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import {
  Button,
  ChoiceList,
  Columns,
  Labelled,
  Notice,
  Panel,
  Segmented,
  TextField,
  Toast,
  Toggle,
  useWideLayout,
} from '@/shared/ui';

import { CardLookButton } from './CardLookButton';
import { useSaveProfile } from '../api/useSaveProfile';
import {
  draftChanges,
  draftHandle,
  FULL_NAME_MAX,
  hasChanges,
  identityProblem,
  NICKNAME_MAX,
  type ProfileDraft,
} from '../model/profileDraft';
import { SEXES, sexLabel } from '../model/sex';
import { STRONG_FEET } from '../model/strongFoot';

/**
 * The form of "Réglages", one panel per question (#327): who I am (photo, nickname, real name,
 * tag: US-03, #20), how I play (favourite position, strong foot, self-assessment), my card (the
 * way to its editor, and all of what it shows in one place), then my data. The player changes
 * what they want, then "Enregistrer" sends it and a toast confirms; "Annuler les modifications"
 * goes back to the saved values (#138).
 *
 * The form keeps only the edits, over the saved values: once saved and refetched, the edits
 * are dropped and the form shows the API's values again, with nothing to reconcile.
 */
export function ProfileForm({
  saved,
  photo,
  selfAssessment,
  account,
}: {
  saved: ProfileDraft;
  /** The photo and the name, on top of the identity. */
  photo: ReactNode;
  /** The way to the self-assessment. */
  selfAssessment: ReactNode;
  /** What follows the form: my data, the logout. */
  account: ReactNode;
}) {
  const wide = useWideLayout();
  // From 1280 px, three columns: the whole page fits on one screen of a computer (#148).
  const { width } = useWindowDimensions();
  const three = wide && width >= 1280;
  const dense = wide;
  const sport = useSport(DEFAULT_SPORT);
  const save = useSaveProfile(DEFAULT_SPORT);
  const [edits, setEdits] = useState<Partial<ProfileDraft>>({});
  const [toast, setToast] = useState<number | null>(null);

  const draft: ProfileDraft = { ...saved, ...edits };
  const changes = draftChanges(saved, draft);
  const dirty = hasChanges(changes);
  // Only a changed identity is checked: the saved one may predate a rule.
  const problem = changes.identity ? identityProblem(draft) : null;
  const edit = (change: Partial<ProfileDraft>) => {
    save.reset();
    setEdits((current) => ({ ...current, ...change }));
  };

  // The generated types leave every field optional: keep the entries that have a code.
  const positions = (sport.data?.positions ?? []).flatMap(({ code, name }) =>
    code ? [{ value: code, label: positionLabel(code, name), ...positionLook(code) }] : [],
  );
  const submit = async () => {
    let error: string | null;
    try {
      error = await save.mutateAsync(changes);
    } catch {
      error = 'Pas de connexion au serveur. Réessaie.';
    }
    if (error === null) {
      setEdits({});
      // A new id on every save, so saving twice shows the toast twice.
      setToast((id) => (id ?? 0) + 1);
    }
  };
  const busy = save.isPending;

  const identity = (
    <Panel dense={dense} title="Mon profil">
      {photo}
      <TextField
        label="Pseudo"
        value={draft.nickname}
        maxLength={NICKNAME_MAX}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!busy}
        onChangeText={(nickname) => edit({ nickname })}
      />
      <TextField
        label="Nom"
        hint="Facultatif si tu as un pseudo."
        value={draft.fullName}
        maxLength={FULL_NAME_MAX}
        autoComplete="name"
        editable={!busy}
        onChangeText={(fullName) => edit({ fullName })}
      />
      <TextField
        label="Tag"
        hint={`3 lettres ou chiffres. Ton identifiant : ${draftHandle(draft)}`}
        value={draft.tag}
        maxLength={3}
        autoCapitalize="characters"
        autoCorrect={false}
        editable={!busy}
        onChangeText={(tag) => edit({ tag: tag.toUpperCase() })}
      />
      {saved.sex ? (
        // Set once (#183): shown, no longer a choice.
        <Labelled label="Sexe">
          <Text className="font-body-semibold text-base text-ink">{sexLabel(saved.sex)}</Text>
        </Labelled>
      ) : (
        <Labelled
          label="Sexe"
          hint="Facultatif. Sert à accorder les textes de l’app. Une fois enregistré, il ne pourra plus changer."
        >
          <Segmented
            label="Sexe"
            options={SEXES}
            value={draft.sex}
            disabled={busy}
            onChange={(sex) => edit({ sex })}
          />
        </Labelled>
      )}
      {problem ? <Notice tone="error" message={problem} /> : null}
    </Panel>
  );

  // One such panel per sport later (#223).
  const play = (
    <Panel dense={dense} title={`Mon jeu · ${sport.data?.name ?? 'Mon sport'}`}>
      <Labelled label="Poste préféré">
        <ChoiceList
          dense={dense}
          label="Poste préféré"
          options={positions}
          value={draft.position}
          disabled={busy}
          onChange={(position) => edit({ position })}
        />
      </Labelled>
      <Labelled label="Pied fort">
        <ChoiceList
          dense={dense}
          label="Pied fort"
          options={STRONG_FEET}
          value={draft.strongFoot}
          disabled={busy}
          onChange={(strongFoot) => edit({ strongFoot })}
        />
      </Labelled>
      <Labelled label="Mon ressenti" hint="Comment tu te vois, sur le graphique de ta carte.">
        {selfAssessment}
      </Labelled>
    </Panel>
  );

  const shows = [
    { icon: 'pin', label: 'Mon poste', detail: 'Sous ta note', key: 'showPosition' },
    { icon: 'boot', label: 'Mon pied fort', detail: 'Sous ton nom', key: 'showStrongFoot' },
    { icon: 'crest', label: 'Mon titre', detail: 'Son bandeau et son écusson', key: 'showAtout' },
    {
      icon: 'trophy',
      label: 'Mes trophées de MVP',
      detail: 'Avec tes buts et tes passes',
      key: 'showManOfTheMatch',
    },
  ] as const;
  const card = (
    <Panel dense={dense} title="Ma carte">
      <CardLookButton />
      <Labelled label="Ce qu’elle montre">
        {shows.map(({ icon, label, detail, key }) => (
          <Toggle
            key={key}
            icon={icon}
            label={label}
            detail={detail}
            value={draft[key]}
            disabled={busy}
            onChange={(shown) => edit({ [key]: shown })}
          />
        ))}
      </Labelled>
    </Panel>
  );

  const feedback = (
    <>
      {save.data ? <Notice tone="error" message={save.data} /> : null}
      {toast !== null ? (
        <Toast message="Modifications enregistrées" id={toast} onHide={() => setToast(null)} />
      ) : null}
    </>
  );
  const cancel = () => {
    save.reset();
    setEdits({});
  };

  // On a computer (#148): a bar on top with the save buttons, always in view, then the page in
  // columns, dense enough to fit on one screen: three from 1280 px, else two.
  if (wide) {
    return (
      <View className="gap-4">
        <View className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
          <Text
            className={`flex-1 font-body-semibold text-sm ${dirty ? 'text-brand' : 'text-ink-muted'}`}
          >
            {busy
              ? 'Enregistrement…'
              : dirty
                ? 'Modifications non enregistrées'
                : 'Tout est enregistré'}
          </Text>
          <Button
            label="Annuler"
            variant="secondary"
            size="sm"
            onPress={cancel}
            disabled={!dirty || busy}
          />
          <Button
            label="Enregistrer"
            size="sm"
            onPress={submit}
            loading={busy}
            disabled={!dirty || problem !== null}
          />
        </View>
        {feedback}
        {three ? (
          <Columns>
            {identity}
            {play}
            <>
              {card}
              {account}
            </>
          </Columns>
        ) : (
          <Columns>
            <>
              {identity}
              {account}
            </>
            <>
              {card}
              {play}
            </>
          </Columns>
        )}
      </View>
    );
  }

  // On a phone: one column, the save buttons after the form, the account (my data,
  // logout) at the very end.
  return (
    <View className="w-full gap-5">
      {identity}
      {card}
      {play}
      <View className="gap-3">
        {feedback}
        {dirty && !busy ? (
          <Text className="font-body-semibold text-sm text-brand">
            Modifications non enregistrées
          </Text>
        ) : null}
        <Button
          label="Enregistrer"
          onPress={submit}
          loading={busy}
          disabled={!dirty || problem !== null}
        />
        <Button
          label="Annuler les modifications"
          variant="secondary"
          onPress={cancel}
          disabled={!dirty || busy}
        />
      </View>
      {account}
    </View>
  );
}
