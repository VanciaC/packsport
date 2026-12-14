import { useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { badgeTitles, isRare, TierTitle, titleDetail, useMyBadges } from '@/features/badge';
import { positionLabel, useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import {
  Button,
  ChoiceList,
  Columns,
  Notice,
  Panel,
  SectionTitle,
  Segmented,
  TextField,
  Toast,
  Toggle,
  useWideLayout,
} from '@/shared/ui';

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
 * The form of "Réglages": the identity (nickname, real name, tag: US-03, #20), then, under the
 * sport's name (#223: one such block per sport later), the favourite position and the strong
 * foot (US-03), the atout (US-56, #102), each
 * with a "show on my card" switch. The player changes what they want, then "Enregistrer" sends
 * it and a toast confirms; "Annuler les modifications" goes back to the saved values (#138).
 *
 * The form keeps only the edits, over the saved values: once saved and refetched, the edits
 * are dropped and the form shows the API's values again, with nothing to reconcile.
 */
export function ProfileForm({
  saved,
  photo,
  extras,
}: {
  saved: ProfileDraft;
  /** The photo block, first of the page. */
  photo: ReactNode;
  /** What follows the form: the self-assessment, the logout. */
  extras: ReactNode;
}) {
  const wide = useWideLayout();
  // From 1280 px, three columns: the whole page fits on one screen of a computer (#148).
  const { width } = useWindowDimensions();
  const three = wide && width >= 1280;
  const dense = wide;
  const sport = useSport(DEFAULT_SPORT);
  // #307: every badge I unlocked can be the title of my card.
  const badges = useMyBadges(DEFAULT_SPORT);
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
  // #307: my badges first, the rarest on top and lit, each with its level; then the starter
  // atouts open to everyone. A badge's own atout (US-56) comes as that badge.
  const atouts = [
    ...badgeTitles(badges.data ?? []).map((badge) => ({
      value: badge.value,
      label: badge.title,
      detail: titleDetail(badge.tier),
      aside: badge.tier ? <TierTitle title={badge.title} tier={badge.tier} size="chip" /> : null,
      featured: isRare(badge.tier),
    })),
    ...(sport.data?.atouts ?? []).flatMap(({ code, title, starter, positionCode }) =>
      code && title && starter
        ? [
            {
              value: code,
              label: title,
              detail: positionCode ? `Idéal pour : ${positionLabel(positionCode)}` : undefined,
            },
          ]
        : [],
    ),
  ];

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
    <Panel dense={dense} title="Mon identité">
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
        <View className="gap-1.5">
          <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
            Sexe
          </Text>
          <Text className="font-body-semibold text-base text-ink">{sexLabel(saved.sex)}</Text>
        </View>
      ) : (
        <View className="gap-1.5">
          <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
            Sexe
          </Text>
          <Segmented
            label="Sexe"
            options={SEXES}
            value={draft.sex}
            disabled={busy}
            onChange={(sex) => edit({ sex })}
          />
          <Text className="font-body text-xs text-ink-muted">
            Facultatif. Sert à accorder les textes de l’app. Une fois enregistré, il ne pourra plus
            changer.
          </Text>
        </View>
      )}
      {problem ? <Notice tone="error" message={problem} /> : null}
    </Panel>
  );

  const play = (
    <>
      <SectionTitle>{sport.data?.name ?? 'Mon sport'}</SectionTitle>
      <Panel dense={dense} title="Poste préféré">
        <ChoiceList
          dense={dense}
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
      </Panel>
      <Panel dense={dense} title="Pied fort">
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
      </Panel>
    </>
  );

  const atout = (
    <Panel
      dense={dense}
      title="Mon atout"
      hint="Sous ton nom sur ta carte : un atout, ou un de tes badges. Plus il est rare, plus il brille."
    >
      <ChoiceList
        dense={dense}
        scrollFrom={5}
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
      <Toggle
        label="Afficher mes titres de MVP sur ma carte"
        value={draft.showManOfTheMatch}
        disabled={busy}
        onChange={(showManOfTheMatch) => edit({ showManOfTheMatch })}
      />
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
            <>
              {photo}
              {identity}
            </>
            <>{play}</>
            <>
              {atout}
              {extras}
            </>
          </Columns>
        ) : (
          <Columns>
            <>
              {photo}
              {identity}
              {extras}
            </>
            <>
              {play}
              {atout}
            </>
          </Columns>
        )}
      </View>
    );
  }

  // On a phone: one column, the save buttons after the form, the extras (self-assessment,
  // logout) at the very end.
  return (
    <View className="w-full gap-5">
      {photo}
      {identity}
      {play}
      {atout}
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
      {extras}
    </View>
  );
}
