import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { FriendPicker, PersonRow } from '@/features/friend';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme, type TeamColorCode } from '@/shared/theme';
import {
  BackButton,
  Button,
  Columns,
  Crest,
  Icon,
  Notice,
  PageHeader,
  Panel,
  Screen,
  TextField,
  Title,
  useToast,
} from '@/shared/ui';

import { useChangeCrest } from '../api/useTeamManagement';
import {
  useAddTeamGuest,
  useCreateTeam,
  useInviteToTeam,
  useInviteToTeamByHandle,
} from '../api/useTeams';
import { useCrestFramer, type FramedCrest } from '../components/CrestEditor';
import { CroppedCrest } from '../components/CroppedCrest';
import { ColorPicker } from '../components/TeamSettings';
import { TEAM_NAME_MAX } from '../model/teams';
import {
  addInvitee,
  createLabel,
  inviteeKey,
  inviteeLabel,
  pickedFriendIds,
  removeInvitee,
  type Invitee,
} from '../model/newTeam';

/**
 * "Créer une équipe" (US-07, #86): the team as it will look (crest, name, colour) and who it
 * invites, all chosen before it exists. One button creates it, the player its captain, then
 * sends its crest and its invitations and adds its guests, and opens its page. If one of those
 * fails, the team exists all the same: the page says what to do again from "Gérer".
 */
export function NewTeamScreen() {
  const create = useCreateTeam();
  const changeCrest = useChangeCrest();
  const invite = useInviteToTeam();
  const inviteByHandle = useInviteToTeamByHandle();
  const addGuest = useAddTeamGuest();
  const toast = useToast();
  const [name, setName] = useState('');
  const [color, setColor] = useState<TeamColorCode | null>(null);
  const [crest, setCrest] = useState<FramedCrest | null>(null);
  const [invitees, setInvitees] = useState<Invitee[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The crest waits here until the team exists: framing it only keeps it.
  const framer = useCrestFramer({
    title: 'Blason de l’équipe',
    saving: false,
    save: async (framed) => {
      setCrest(framed);
      return null;
    },
  });

  const add = (invitee: Invitee) => setInvitees((list) => addInvitee(list, invitee));

  const submit = async () => {
    setBusy(true);
    const created = await create.mutateAsync({
      sportCode: DEFAULT_SPORT,
      name: name.trim(),
      color,
    });
    if (created.error !== null || !created.id) {
      setBusy(false);
      setError(created.error ?? 'L’équipe n’a pas pu être créée.');
      return;
    }
    const teamId = created.id;
    // One after the other: each answer says whether that step went through.
    const failures: string[] = [];
    if (crest && (await changeCrest.mutateAsync({ teamId, ...crest })) !== null) {
      failures.push('le blason');
    }
    for (const invitee of invitees) {
      const message =
        invitee.kind === 'friend'
          ? await invite.mutateAsync({ teamId, playerId: invitee.playerId })
          : invitee.kind === 'handle'
            ? await inviteByHandle.mutateAsync({ teamId, handle: invitee.handle })
            : await addGuest.mutateAsync({ teamId, name: invitee.name });
      if (message !== null) failures.push(inviteeLabel(invitee).name);
    }
    setBusy(false);
    if (failures.length === 0) toast('Équipe créée.', 'success');
    else toast(`Équipe créée, sauf : ${failures.join(', ')}. Réessaie depuis « Gérer ».`, 'error');
    // Its page in place of this one: "Retour" from there goes back to the teams.
    router.replace({ pathname: '/team', params: { id: teamId } });
  };

  return (
    <Screen insideTabs>
      <PageHeader leading={<BackButton />} action={<MyAvatarLink />}>
        <Title subtitle="Tu en deviens le capitaine">Créer une équipe</Title>
      </PageHeader>

      <Columns>
        <Panel title="Identité" hint="Tout se change ensuite depuis « Gérer »">
          <View className="flex-row items-center gap-4">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={crest ? 'Changer le blason' : 'Ajouter un blason'}
              onPress={framer.choose}
              className="active:opacity-80"
            >
              {crest ? (
                <CroppedCrest uri={crest.asset.uri} crop={crest.crop} color={color} size={88} />
              ) : (
                <Crest name={name} color={color} size={88} />
              )}
              <PencilBadge />
            </Pressable>
            <View className="min-w-0 flex-1 gap-1">
              <Text className="font-body-semibold text-sm text-ink">Blason</Text>
              <Text className="font-body text-xs text-ink-muted">
                Touche-le pour choisir une image, recadrée en carré. Facultatif.
              </Text>
              {crest ? (
                <View className="self-start">
                  <Button
                    label="Retirer"
                    variant="secondary"
                    size="sm"
                    onPress={() => setCrest(null)}
                  />
                </View>
              ) : null}
            </View>
          </View>
          <TextField
            label="Nom de l’équipe"
            value={name}
            onChangeText={setName}
            maxLength={TEAM_NAME_MAX}
          />
          <ColorPicker value={color} onChange={setColor} />
        </Panel>

        <Panel
          title="Inviter"
          hint="Ils reçoivent une invitation à la création ; un invité sans l’app rejoint l’équipe tout de suite"
        >
          <FriendPicker
            excluded={pickedFriendIds(invitees)}
            action="Ajouter"
            onPick={(friend) =>
              add({
                kind: 'friend',
                playerId: friend.playerId ?? '',
                name: friend.displayName ?? '',
                photoUrl: friend.photoUrl,
              })
            }
            onHandle={async (handle) => add({ kind: 'handle', handle })}
          />
          <GuestField onAdd={(guest) => add({ kind: 'guest', name: guest })} />

          {invitees.length > 0 ? (
            <View className="gap-2">
              <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
                Ta sélection ({invitees.length})
              </Text>
              {invitees.map((invitee) => {
                const label = inviteeLabel(invitee);
                return (
                  <PersonRow
                    key={inviteeKey(invitee)}
                    name={label.name}
                    detail={label.detail}
                    photoUrl={invitee.kind === 'friend' ? invitee.photoUrl : null}
                  >
                    <Button
                      label="Enlever"
                      variant="secondary"
                      size="sm"
                      onPress={() =>
                        setInvitees((list) => removeInvitee(list, inviteeKey(invitee)))
                      }
                    />
                  </PersonRow>
                );
              })}
            </View>
          ) : null}
        </Panel>
      </Columns>

      {error ? <Notice tone="error" message={error} /> : null}
      <View className="self-start">
        <Button
          label={createLabel(invitees)}
          icon="arrow-right"
          loading={busy}
          disabled={name.trim().length === 0}
          onPress={submit}
        />
      </View>
      {framer.modal}
    </Screen>
  );
}

function PencilBadge() {
  const { colors } = useTheme();
  return (
    <View
      style={{ width: 26, height: 26, right: -4, bottom: -4 }}
      className="absolute items-center justify-center rounded-full border-2 border-surface bg-brand"
    >
      <Icon name="pencil" size={14} color={colors['on-brand']} />
    </View>
  );
}

/** A guest by name (US-52): added to the selection, the field ready for the next one. */
function GuestField({ onAdd }: { onAdd: (name: string) => void }) {
  const [name, setName] = useState('');
  const submit = () => {
    if (!name.trim()) return;
    onAdd(name);
    setName('');
  };
  return (
    <View className="flex-row items-end gap-2">
      <View className="flex-1">
        <TextField
          label="Ou un invité, sans l’app"
          hint="Il rejoint l’équipe dès sa création."
          value={name}
          onChangeText={setName}
          submitBehavior="submit"
          onSubmitEditing={submit}
          maxLength={60}
        />
      </View>
      <Button
        label="Ajouter"
        variant="secondary"
        size="sm"
        disabled={!name.trim()}
        onPress={submit}
      />
    </View>
  );
}
