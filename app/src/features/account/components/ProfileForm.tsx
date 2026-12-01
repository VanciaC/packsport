import { useState } from 'react';
import { Text, View } from 'react-native';

import { positionLabel, useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { Button, ChoiceChips, Notice, Segmented, TextField, Toast, Toggle } from '@/shared/ui';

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
import { STRONG_FEET } from '../model/strongFoot';

/**
 * The form of "Mon profil": the identity (nickname, real name, tag: US-03, #20), then "Sur le
 * terrain": the favourite position and the strong foot (US-03), the atout (US-56, #102), each
 * with a "show on my card" switch. The player changes what they want, then "Enregistrer" sends
 * it and a toast confirms; "Annuler les modifications" goes back to the saved values (#138).
 *
 * The form keeps only the edits, over the saved values: once saved and refetched, the edits
 * are dropped and the form shows the API's values again, with nothing to reconcile.
 */
export function ProfileForm({ saved }: { saved: ProfileDraft }) {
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
    code ? [{ value: code, label: positionLabel(code, name) }] : [],
  );
  // Unlocked atouts only: achievements will unlock the others (#56).
  const atouts = (sport.data?.atouts ?? []).flatMap(({ code, title, starter }) =>
    code && title && starter ? [{ value: code, label: title }] : [],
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

  return (
    <View className="w-full gap-5">
      <Text className="font-display-bold text-xl uppercase text-ink">Mon identité</Text>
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
        hint="Ton vrai nom, si tu veux que tes potes te retrouvent. Le pseudo ou le nom suffit."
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
      {problem ? <Notice tone="error" message={problem} /> : null}

      <Text className="font-display-bold text-xl uppercase text-ink">Sur le terrain</Text>
      <Field title="Poste préféré">
        <ChoiceChips
          label="Poste préféré"
          options={positions}
          value={draft.position}
          disabled={busy}
          onChange={(position) => edit({ position })}
        />
        <Toggle
          label="Afficher mon poste sur ma carte"
          value={draft.showPosition}
          disabled={busy}
          onChange={(showPosition) => edit({ showPosition })}
        />
      </Field>
      <Field title="Pied fort">
        <Segmented
          label="Pied fort"
          options={STRONG_FEET}
          value={draft.strongFoot}
          disabled={busy}
          onChange={(strongFoot) => edit({ strongFoot })}
        />
        <Toggle
          label="Afficher mon pied fort sur ma carte"
          value={draft.showStrongFoot}
          disabled={busy}
          onChange={(showStrongFoot) => edit({ showStrongFoot })}
        />
      </Field>
      <Field
        title="Mon atout"
        hint="Ce qui te distingue, sous ton nom sur ta carte. D’autres atouts se débloqueront avec les succès."
      >
        <ChoiceChips
          label="Mon atout"
          options={atouts}
          value={draft.atout}
          disabled={busy}
          onChange={(atout) => edit({ atout })}
        />
        <Toggle
          label="Afficher mon atout sur ma carte"
          value={draft.showAtout}
          disabled={busy}
          onChange={(showAtout) => edit({ showAtout })}
        />
      </Field>

      {save.data ? <Notice tone="error" message={save.data} /> : null}
      {toast !== null ? (
        <Toast message="Modifications enregistrées" id={toast} onHide={() => setToast(null)} />
      ) : null}
      <View className="gap-3">
        <Button
          label="Enregistrer"
          onPress={submit}
          loading={busy}
          disabled={!dirty || problem !== null}
        />
        <Button
          label="Annuler les modifications"
          variant="secondary"
          onPress={() => {
            save.reset();
            setEdits({});
          }}
          disabled={!dirty || busy}
        />
      </View>
    </View>
  );
}

function Field({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-2">
      <Text className="font-body-semibold text-sm text-ink-muted">{title}</Text>
      {hint ? <Text className="font-body text-xs text-ink-muted">{hint}</Text> : null}
      {children}
    </View>
  );
}
