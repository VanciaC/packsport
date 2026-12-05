import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { teamColorCodes, teamColors, useTheme } from '@/shared/theme';
import {
  Button,
  ConfirmButton,
  Icon,
  Notice,
  Panel,
  TextField,
  useErrorToast,
  useToast,
} from '@/shared/ui';

import {
  useDeleteTeam,
  useRemoveCrest,
  useUpdateTeam,
  type TeamColorCode,
} from '../api/useTeamManagement';
import type { TeamDetails } from '../api/useTeams';
import { TEAM_NAME_MAX } from '../model/teams';

import { EditableCrest } from './CrestEditor';

/**
 * The team's look (US-07, #175), for its captain and managers: its crest, framed square like the
 * profile photo; its name, the tag staying; its colour among ten, or none.
 */
export function TeamSettings({
  team,
  onEditCrest,
}: {
  team: TeamDetails;
  onEditCrest: () => void;
}) {
  return (
    <Panel title="Identité de l’équipe" hint="Ce que tout le monde voit de ton équipe">
      <CrestSettings team={team} onEditCrest={onEditCrest} />
      <IdentitySettings team={team} />
    </Panel>
  );
}

function CrestSettings({ team, onEditCrest }: { team: TeamDetails; onEditCrest: () => void }) {
  const remove = useRemoveCrest();
  const setError = useErrorToast();
  return (
    <View className="gap-3">
      <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
        Blason
      </Text>
      <View className="flex-row items-center gap-4">
        <EditableCrest team={team} size={72} onEdit={onEditCrest} />
        <View className="flex-1 gap-2">
          <Text className="font-body text-sm text-ink-muted">
            JPEG, PNG ou WebP, 5 Mo au plus. Tu le cadres en carré.
          </Text>
          <View className="flex-row flex-wrap gap-2">
            <Button
              label={team.crestUrl ? 'Changer' : 'Choisir un blason'}
              variant="secondary"
              size="sm"
              onPress={onEditCrest}
            />
            {team.crestUrl ? (
              <Button
                label="Retirer"
                variant="secondary"
                size="sm"
                loading={remove.isPending}
                onPress={async () => setError(await remove.mutateAsync({ teamId: team.id! }))}
              />
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

function IdentitySettings({ team }: { team: TeamDetails }) {
  const update = useUpdateTeam();
  const toast = useToast();
  const [name, setName] = useState(team.name ?? '');
  const [color, setColor] = useState<TeamColorCode | null>(
    (team.color as TeamColorCode | undefined) ?? null,
  );
  const [error, setError] = useState<string | null>(null);
  const tag = team.handle?.split('#')[1];
  const changed = name.trim() !== (team.name ?? '') || color !== (team.color ?? null);

  const save = async () => {
    const message = await update.mutateAsync({ teamId: team.id!, name: name.trim(), color });
    setError(message);
    if (message === null) toast('Équipe enregistrée.', 'success');
  };

  return (
    <View className="gap-3">
      <TextField
        label="Nom de l’équipe"
        hint={
          tag
            ? `Le tag #${tag} reste : ton identifiant devient « ${name.trim() || '…'}#${tag} ».`
            : undefined
        }
        value={name}
        onChangeText={setName}
        maxLength={TEAM_NAME_MAX}
      />
      <ColorPicker value={color} onChange={setColor} />
      {error ? <Notice tone="error" message={error} /> : null}
      <View className="self-start">
        <Button
          label="Enregistrer"
          size="sm"
          loading={update.isPending}
          disabled={!changed || name.trim().length === 0}
          onPress={save}
        />
      </View>
    </View>
  );
}

/** The ten colours of a team (US-07), and "none". Each swatch is a radio button. */
export function ColorPicker({
  value,
  onChange,
}: {
  value: TeamColorCode | null;
  onChange: (color: TeamColorCode | null) => void;
}) {
  const { colors } = useTheme();
  return (
    <View className="gap-2">
      <Text className="font-body-bold text-xs uppercase tracking-widest text-ink-muted">
        Couleur
      </Text>
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: value === null }}
          accessibilityLabel="Aucune couleur"
          onPress={() => onChange(null)}
          className={`h-10 items-center justify-center rounded-full border-2 px-3 ${value === null ? 'border-brand' : 'border-line'}`}
        >
          <Text className="font-body-semibold text-xs text-ink-muted">Aucune</Text>
        </Pressable>
        {teamColorCodes.map((code) => {
          const swatch = teamColors[code];
          const selected = value === code;
          return (
            <Pressable
              key={code}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={swatch.label}
              onPress={() => onChange(code)}
              style={{
                borderColor: selected ? colors.brand : colors.line,
              }}
              className="h-10 w-10 items-center justify-center rounded-full border-2 p-0.5"
            >
              <View
                style={{ backgroundColor: swatch.fill }}
                className="h-full w-full items-center justify-center rounded-full"
              >
                {selected ? <Icon name="check" size={16} color={swatch.on} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** The captain deletes the team (US-07), after confirming. */
export function DeleteTeam({ team }: { team: TeamDetails }) {
  const remove = useDeleteTeam();
  const setError = useErrorToast();
  return (
    <View className="gap-2 rounded-2xl border border-danger bg-surface p-5">
      <Text className="font-body text-sm text-ink-muted">
        Supprimer l’équipe annule ses défis et ses invitations. Les matchs joués restent dans
        l’historique de chacun, sous le nom du côté.
      </Text>
      <View className="self-start">
        <ConfirmButton
          label="Supprimer l’équipe"
          icon="trash"
          title={`Supprimer ${team.name} ?`}
          message="L’équipe disparaît pour tous ses membres. Ses matchs passés restent dans leur historique. Ce n’est pas réversible."
          confirmLabel="Supprimer l’équipe"
          variant="danger"
          size="sm"
          loading={remove.isPending}
          onConfirm={async () => {
            const message = await remove.mutateAsync({ teamId: team.id! });
            setError(message);
            if (message === null) router.replace('/teams');
          }}
        />
      </View>
    </View>
  );
}
