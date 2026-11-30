import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { apiUrl } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import { Avatar, Button, Notice, Screen, Title } from '@/shared/ui';

import { useChangePhoto, useRemovePhoto } from '../api/usePhoto';
import { useMe } from '../api/useMe';
import { photoProblem } from '../model/photo';

type Message = { tone: 'error' | 'success'; text: string };

/**
 * The message after a change: the API's refusal, or `done`. The hooks resolve with a refusal;
 * they only throw when the request never got an answer (no network).
 */
async function outcome(request: Promise<string | null>, done: string): Promise<Message> {
  try {
    const error = await request;
    return error ? { tone: 'error', text: error } : { tone: 'success', text: done };
  } catch {
    return { tone: 'error', text: 'Pas de connexion au serveur. Réessaie.' };
  }
}

/**
 * "Mon profil" (US-03, #20), opened from the avatar of the screen headers. For now the
 * profile photo: picked from the phone's gallery or, on the web, a file; the API crops it
 * square (#92). Position, strong foot and name changes come with the rest of US-03.
 */
export function ProfileScreen() {
  const { colors } = useTheme();
  const me = useMe();
  const change = useChangePhoto();
  const remove = useRemovePhoto();
  const [message, setMessage] = useState<Message | null>(null);
  const busy = change.isPending || remove.isPending;

  if (me.isPending) {
    return (
      <Screen insideTabs>
        <Title>Mon profil</Title>
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du profil" />
      </Screen>
    );
  }
  if (!me.data) {
    return (
      <Screen insideTabs>
        <Title>Mon profil</Title>
        <Notice tone="error" message="Ton profil n’a pas pu être chargé. Réessaie plus tard." />
      </Screen>
    );
  }

  const name = me.data.displayName ?? '';
  const hasPhoto = Boolean(me.data.photoUrl);

  const choose = async () => {
    setMessage(null);
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      // On a phone the player frames the square the card shows; the web has no editor and
      // the API crops around the center.
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return;
    const problem = photoProblem(asset);
    if (problem) {
      setMessage({ tone: 'error', text: problem });
      return;
    }
    setMessage(await outcome(change.mutateAsync(asset), 'Photo enregistrée.'));
  };

  const drop = async () => {
    setMessage(null);
    setMessage(await outcome(remove.mutateAsync(), 'Photo retirée.'));
  };

  return (
    <Screen insideTabs>
      <Title subtitle={me.data.handle ? `@${me.data.handle}` : undefined}>Mon profil</Title>
      <View className="w-full max-w-md items-center gap-5 self-center">
        <Avatar name={name} photoUri={apiUrl(me.data.photoUrl)} size={140} />
        <Text className="font-display-bold text-3xl uppercase text-ink">{name}</Text>
        <Text className="text-center font-body text-sm text-ink-muted">
          Ta photo apparaît sur ta carte et quand tes potes te notent. JPEG, PNG ou WebP, 5 Mo
          maximum, recadrée en carré.
        </Text>
        {message ? <Notice tone={message.tone} message={message.text} /> : null}
        <View className="w-full gap-3">
          <Button
            label={hasPhoto ? 'Changer ma photo' : 'Choisir une photo'}
            onPress={choose}
            loading={change.isPending}
            disabled={busy}
          />
          {hasPhoto ? (
            <Button
              label="Retirer ma photo"
              variant="secondary"
              onPress={drop}
              loading={remove.isPending}
              disabled={busy}
            />
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
