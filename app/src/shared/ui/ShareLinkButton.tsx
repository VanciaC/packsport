import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';

import { Button } from './Button';
import { Notice } from './Notice';
import { useToast } from './ToastProvider';

type Shared = 'shared' | 'copied' | 'cancelled' | 'failed';

/**
 * Shares a page of the app by its link (US-61): the phone's share sheet (WhatsApp, SMS…), or on a
 * computer without one, the link copied. The link opens the app at `path`, on the web its own
 * address, on a phone the app's scheme.
 */
export function ShareLinkButton({
  path,
  title,
  label = 'Partager',
  size = 'sm',
  accessibilityLabel,
  iconOnly = false,
  block = false,
}: {
  /** The page, e.g. "/players/123". */
  path: string;
  /** What is shared, e.g. "Le profil de Zizou sur PackSport". */
  title: string;
  label?: string;
  size?: 'sm' | 'md';
  /** For screen readers, when the label is short: "Partager le lien de Zizou". */
  accessibilityLabel?: string;
  /**
   * Only the share icon, in a corner (a profile's header on a phone, #289): what happened is
   * said in a toast, as there is no room under it for a notice.
   */
  iconOnly?: boolean;
  /** The main action of a window: filled, the whole width (a guest's link, #289). */
  block?: boolean;
}) {
  if (iconOnly) {
    return (
      <ShareIcon
        path={path}
        title={title}
        accessibilityLabel={accessibilityLabel ?? label}
        size={size}
      />
    );
  }
  return (
    <ShareWithNotice
      path={path}
      title={title}
      label={label}
      size={size}
      accessibilityLabel={accessibilityLabel}
      block={block}
    />
  );
}

function ShareIcon({
  path,
  title,
  accessibilityLabel,
  size,
}: {
  path: string;
  title: string;
  accessibilityLabel: string;
  size: 'sm' | 'md';
}) {
  const toast = useToast();
  const url = Linking.createURL(path);
  return (
    <Button
      label={accessibilityLabel}
      icon="share"
      iconOnly
      variant="secondary"
      size={size}
      onPress={async () => {
        const result = await share(url, title);
        if (result === 'copied') toast('Lien copié.');
        if (result === 'failed') toast(`Copie ce lien pour le partager : ${url}`);
      }}
    />
  );
}

function ShareWithNotice({
  path,
  title,
  label,
  size,
  accessibilityLabel,
  block,
}: {
  path: string;
  title: string;
  label: string;
  size: 'sm' | 'md';
  accessibilityLabel?: string;
  block: boolean;
}) {
  const [result, setResult] = useState<Shared | null>(null);
  const url = Linking.createURL(path);

  return (
    <View className="gap-2">
      <View className={block ? '' : 'self-start'}>
        <Button
          label={label}
          icon="share"
          variant={block ? 'primary' : 'secondary'}
          size={size}
          accessibilityLabel={accessibilityLabel}
          onPress={async () => setResult(await share(url, title))}
        />
      </View>
      {result === 'copied' ? <Notice tone="success" message="Lien copié." /> : null}
      {result === 'failed' ? (
        <Notice tone="info" message={`Copie ce lien pour le partager : ${url}`} />
      ) : null}
    </View>
  );
}

async function share(url: string, title: string): Promise<Shared> {
  if (Platform.OS !== 'web') {
    try {
      const { action } = await Share.share({ message: `${title} : ${url}`, url, title });
      return action === Share.dismissedAction ? 'cancelled' : 'shared';
    } catch {
      return 'failed';
    }
  }
  const navigator = globalThis.navigator;
  if (navigator?.share) {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
