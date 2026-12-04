import { Platform } from 'react-native';

/** What the image picker gives: on the web a `File`, on a phone a local `uri`. */
export type ImageAsset = { uri: string; mimeType?: string | null; file?: File | null };

/**
 * Adds an image as the `file` part of a multipart form (profile photo, team crest). A browser
 * needs a Blob (the picker's File, else the blob behind its uri); React Native's FormData reads a
 * local file from `{ uri, name, type }` itself. The API ignores the file name; multipart needs one.
 */
export async function appendImage(form: FormData, asset: ImageAsset, name: string) {
  if (Platform.OS === 'web') {
    const blob = asset.file ?? (await (await fetch(asset.uri)).blob());
    form.append('file', blob, name);
    return;
  }
  const part = { uri: asset.uri, name, type: asset.mimeType ?? 'image/jpeg' };
  form.append('file', part as unknown as Blob);
}
