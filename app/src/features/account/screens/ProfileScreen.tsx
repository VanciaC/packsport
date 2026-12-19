import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';

import { PushSettings } from '@/features/notification';
import { apiUrl, DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  Avatar,
  Button,
  Notice,
  PageHeader,
  Screen,
  ShareLinkButton,
  Title,
  useWideLayout,
} from '@/shared/ui';

import { useChangePhoto, useRemovePhoto, type PhotoAsset } from '../api/usePhoto';
import { LogoutButton } from '../components/LogoutButton';
import { MyDataPanel } from '../components/MyDataPanel';
import { PhotoFramer } from '../components/PhotoFramer';
import { ProfileForm } from '../components/ProfileForm';
import type { CropArea, Size } from '../model/framing';
import { useMe } from '../api/useMe';
import { photoProblem } from '../model/photo';

type Message = { tone: 'error' | 'success'; text: string };

/** The chosen photo, waiting to be framed. */
type Chosen = { asset: PhotoAsset; size: Size };

/** The picker gives the size; should it not, read it from the image. */
async function sizeOf(asset: ImagePicker.ImagePickerAsset): Promise<Size> {
  if (asset.width > 0 && asset.height > 0) return { width: asset.width, height: asset.height };
  return Image.getSize(asset.uri);
}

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
 * "Réglages" (US-03, #20, renamed in #223), opened from the avatar of the screen headers: the profile photo,
 * picked from the phone's gallery or, on the web, a file, then framed by the player (the API
 * crops it there, #92); then one form for the identity (nickname, real name, tag), the
 * position, the strong foot and what the card shows.
 */
export function ProfileScreen() {
  const { colors } = useTheme();
  const me = useMe();
  const wide = useWideLayout();
  const change = useChangePhoto();
  const remove = useRemovePhoto();
  const [message, setMessage] = useState<Message | null>(null);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const busy = change.isPending || remove.isPending;

  if (me.isPending) {
    return (
      <Screen insideTabs>
        <PageHeader>
          <Title>Réglages</Title>
        </PageHeader>
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement du profil" />
      </Screen>
    );
  }
  if (!me.data) {
    return (
      <Screen insideTabs>
        <PageHeader>
          <Title>Réglages</Title>
        </PageHeader>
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
      // No system editor: the web has none, so the player frames the photo in ours, the same
      // on every platform.
      allowsEditing: false,
      quality: 0.85,
    });
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return;
    const problem = photoProblem(asset);
    if (problem) {
      setMessage({ tone: 'error', text: problem });
      return;
    }
    try {
      setChosen({ asset, size: await sizeOf(asset) });
    } catch {
      setMessage({
        tone: 'error',
        text: 'Cette photo n’a pas pu être ouverte. Choisis-en une autre.',
      });
    }
  };

  const save = async (crop: CropArea) => {
    if (!chosen) return;
    const result = await outcome(
      change.mutateAsync({ asset: chosen.asset, crop }),
      'Photo enregistrée.',
    );
    setMessage(result);
    // A refused photo stays in the frame: the message says why, the player can cancel.
    if (result.tone === 'success') setChosen(null);
  };

  const drop = async () => {
    setMessage(null);
    setMessage(await outcome(remove.mutateAsync(), 'Photo retirée.'));
  };

  return (
    <Screen insideTabs>
      {/* No avatar here: it is the page the avatar opens. */}
      <PageHeader>
        <Title subtitle="Ta photo, ton identité et ce que montre ta carte">Réglages</Title>
      </PageHeader>
      {chosen ? (
        <View className="w-full max-w-md items-center gap-5 self-center">
          {message ? <Notice tone={message.tone} message={message.text} /> : null}
          <PhotoFramer
            uri={chosen.asset.uri}
            photo={chosen.size}
            saving={change.isPending}
            onCancel={() => {
              setChosen(null);
              setMessage(null);
            }}
            onConfirm={save}
          />
        </View>
      ) : (
        <ProfileForm
          saved={{
            nickname: me.data.nickname ?? '',
            fullName: me.data.fullName ?? '',
            tag: me.data.tag ?? '',
            position: me.data.positions?.[DEFAULT_SPORT] ?? null,
            strongFoot: me.data.strongFoot ?? null,
            showPosition: me.data.showPosition ?? true,
            showStrongFoot: me.data.showStrongFoot ?? true,
            showAtout: me.data.showAtout ?? true,
            showManOfTheMatch: me.data.showManOfTheMatch ?? true,
            sex: me.data.sex ?? null,
          }}
          photo={
            <>
              {/* Side by side on a computer, to keep the page on one screen (#148). */}
              <View className={wide ? 'flex-row items-center gap-4' : 'items-center gap-3'}>
                <Avatar name={name} photoUri={apiUrl(me.data.photoUrl)} size={wide ? 88 : 128} />
                <View className={wide ? 'min-w-0 flex-1 gap-2' : 'items-center gap-3'}>
                  <View className={wide ? '' : 'items-center'}>
                    <Text
                      numberOfLines={1}
                      className="font-display-bold text-3xl uppercase text-ink"
                    >
                      {name}
                    </Text>
                    {me.data.handle ? (
                      <Text className="font-body text-sm text-ink-muted">@{me.data.handle}</Text>
                    ) : null}
                  </View>
                  {me.data.playerId ? (
                    // US-61: the card as others see it, even without an account.
                    <ShareLinkButton
                      path={`/players/${me.data.playerId}`}
                      title="Mon profil sur PackSport"
                      label="Partager mon profil"
                    />
                  ) : null}
                  <View className={wide ? 'flex-row flex-wrap gap-2' : 'w-full gap-3'}>
                    <Button
                      label={hasPhoto ? 'Changer' : 'Choisir une photo'}
                      size={wide ? 'sm' : 'md'}
                      onPress={choose}
                      loading={change.isPending}
                      disabled={busy}
                    />
                    {hasPhoto ? (
                      <Button
                        label="Retirer"
                        variant="secondary"
                        size={wide ? 'sm' : 'md'}
                        onPress={drop}
                        loading={remove.isPending}
                        disabled={busy}
                      />
                    ) : null}
                  </View>
                </View>
              </View>
              {message ? <Notice tone={message.tone} message={message.text} /> : null}
            </>
          }
          selfAssessment={
            <Button
              label="Faire mon auto-évaluation"
              variant="secondary"
              size={wide ? 'sm' : 'md'}
              onPress={() => router.push('/self-assessment')}
            />
          }
          account={
            <>
              {/* #371: the welcome tour again, and the rules that make a card change. */}
              <Button
                label="Comment ça marche ?"
                variant="secondary"
                size={wide ? 'sm' : 'md'}
                onPress={() => router.push('/how-it-works')}
              />
              {/* #381: pushes on this device, and what they are about. */}
              <PushSettings dense={wide} />
              {/* US-06: download my data, delete my account. */}
              <MyDataPanel dense={wide} />
              {/* The sidebar already has it on a computer; a phone has no sidebar. */}
              {wide ? null : <LogoutButton />}
            </>
          }
        />
      )}
    </Screen>
  );
}
