import { useState } from 'react';
import { Text, View } from 'react-native';

import { positionLabel, useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { Button, ChoiceChips, Notice, Segmented, Toast, Toggle } from '@/shared/ui';

import { useSavePlayingProfile } from '../api/usePlayingProfile';
import { draftChanges, hasChanges, type PlayingDraft } from '../model/playingDraft';
import { STRONG_FEET } from '../model/strongFoot';

/**
 * "Sur le terrain" of "Mon profil": the favourite position and the strong foot (US-03, #20),
 * the atout (US-56, #102), each with a "show on my card" switch. A form (#138): the player
 * changes what they want, then "Enregistrer" sends it and a toast confirms; "Annuler les
 * modifications" goes back to the saved values.
 *
 * The form keeps only the edits, over the saved values: once saved and refetched, the edits
 * are dropped and the form shows the API's values again, with nothing to reconcile.
 */
export function PlayingProfile({ saved }: { saved: PlayingDraft }) {
  const sport = useSport(DEFAULT_SPORT);
  const save = useSavePlayingProfile(DEFAULT_SPORT);
  const [edits, setEdits] = useState<Partial<PlayingDraft>>({});
  const [toast, setToast] = useState<number | null>(null);

  const draft: PlayingDraft = { ...saved, ...edits };
  const changes = draftChanges(saved, draft);
  const dirty = hasChanges(changes);
  const edit = (change: Partial<PlayingDraft>) => {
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
      setToast(Date.now());
    }
  };
  const busy = save.isPending;

  return (
    <View className="w-full gap-5">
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
        <Button label="Enregistrer" onPress={submit} loading={busy} disabled={!dirty} />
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
