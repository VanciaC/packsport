import * as ImagePicker from 'expo-image-picker';
import { useState, type ReactNode } from 'react';
import { Image, Modal, Pressable, Text, View } from 'react-native';

import { PhotoFramer, photoProblem, type CropArea, type Size } from '@/features/account';
import { apiUrl } from '@/shared/config';
import { ThemeScope, useTheme } from '@/shared/theme';
import { Crest, Icon, useErrorToast, useToast } from '@/shared/ui';

import { useChangeCrest } from '../api/useTeamManagement';
import type { TeamDetails } from '../api/useTeams';

/** The chosen image, waiting to be framed. */
type Chosen = { asset: ImagePicker.ImagePickerAsset; size: Size };

/** A framed crest: the image and the square the captain kept, before or after it is sent. */
export type FramedCrest = { asset: ImagePicker.ImagePickerAsset; crop: CropArea };

/**
 * Changing a team's crest (#175) from wherever it shows: `choose` opens the gallery (a file on the
 * web), then `modal` frames the image square over the page, like the profile photo, and sends it.
 * The gallery opens straight from the tap: a browser opens a file picker only from a gesture.
 */
export function useCrestEditor(team: TeamDetails): { choose: () => void; modal: ReactNode } {
  const change = useChangeCrest();
  const toast = useToast();
  return useCrestFramer({
    title: `Blason de ${team.name}`,
    saving: change.isPending,
    save: async (framed) => {
      const message = await change.mutateAsync({ teamId: team.id!, ...framed });
      if (message === null) toast('Blason enregistré.', 'success');
      return message;
    },
  });
}

/**
 * The gallery, then the square framing over the page; `save` does what is done with the framed
 * crest (send it, or keep it until the team exists) and answers an error message, or null.
 */
export function useCrestFramer({
  title,
  saving,
  save: keep,
}: {
  title: string;
  saving: boolean;
  save: (framed: FramedCrest) => Promise<string | null>;
}): { choose: () => void; modal: ReactNode } {
  const setError = useErrorToast();
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const choose = async () => {
    setProblem(null);
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.9,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return;
    const refused = photoProblem(asset);
    if (refused) {
      setError(refused.replace('photo', 'image'));
      return;
    }
    try {
      const size =
        asset.width > 0 && asset.height > 0
          ? { width: asset.width, height: asset.height }
          : await Image.getSize(asset.uri);
      setChosen({ asset, size });
    } catch {
      setError('Cette image n’a pas pu être ouverte. Choisis-en une autre.');
    }
  };

  const save = async (crop: CropArea) => {
    if (!chosen) return;
    const message = await keep({ asset: chosen.asset, crop });
    setProblem(message);
    // A refused image stays in the frame: the message says why, the captain can cancel.
    if (message === null) setChosen(null);
  };

  const close = () => {
    if (!saving) setChosen(null);
  };

  const modal = (
    <Modal visible={chosen !== null} transparent animationType="fade" onRequestClose={close}>
      {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
      <ThemeScope>
        <View className="flex-1 items-center justify-center p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Annuler"
            onPress={close}
            className="absolute inset-0 bg-canvas/80"
          />
          <View className="w-full max-w-md gap-4 rounded-2xl border-2 border-brand bg-surface p-5">
            <Text
              accessibilityRole="header"
              className="font-display-bold text-2xl uppercase text-ink"
            >
              {title}
            </Text>
            {chosen ? (
              <PhotoFramer
                uri={chosen.asset.uri}
                photo={chosen.size}
                saving={saving}
                shape="square"
                hint="Fais glisser l’image pour centrer le blason dans le cadre."
                frameLabel="Cadrage du blason"
                confirmLabel="Enregistrer le blason"
                onCancel={close}
                onConfirm={save}
              />
            ) : null}
            {problem ? (
              <Text className="font-body-semibold text-sm text-danger">{problem}</Text>
            ) : null}
          </View>
        </View>
      </ThemeScope>
    </Modal>
  );

  return { choose: () => void choose(), modal };
}

/**
 * A team's crest that a captain or a manager taps to change (#175): a pencil in a corner says so.
 * For the others, the crest alone.
 */
export function EditableCrest({
  team,
  size,
  onEdit,
}: {
  team: TeamDetails;
  size: number;
  /** Opens the gallery; none when the player may not change the crest. */
  onEdit?: () => void;
}) {
  const { colors } = useTheme();
  const crest = (
    <Crest name={team.name ?? ''} uri={apiUrl(team.crestUrl)} color={team.color} size={size} />
  );
  if (!onEdit) return crest;
  const badge = Math.max(22, Math.round(size * 0.3));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={team.crestUrl ? 'Changer le blason' : 'Ajouter un blason'}
      onPress={onEdit}
      className="active:opacity-80"
    >
      {crest}
      <View
        style={{ width: badge, height: badge, right: -4, bottom: -4 }}
        className="absolute items-center justify-center rounded-full border-2 border-surface bg-brand"
      >
        <Icon name="pencil" size={Math.round(badge * 0.55)} color={colors['on-brand']} />
      </View>
    </Pressable>
  );
}
