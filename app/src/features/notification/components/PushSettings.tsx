import { Text, View } from 'react-native';

import { anchors } from '@/shared/links';
import { Button, Notice, Panel, ScrollAnchor, Toggle, useToast } from '@/shared/ui';

import { askPermission, pushEnvironment } from '../api/browserPush';
import {
  usePushPreferences,
  usePushPublicKey,
  useDevicePush,
  useSendTestPush,
  useSetPushCategory,
  useTurnPushOff,
  useTurnPushOn,
} from '../api/usePush';
import { CATEGORY_LOOK, PUSH_CATEGORIES } from '../model/categories';

const TITLE = 'Notifications';

/**
 * "Notifications sur cet appareil" in "Réglages" (#381): pushes for this phone or computer, then
 * what they are about. The browser's permission is asked only when the player turns the switch on,
 * never when the page opens. Hidden where the device can't receive them, or while the server sends
 * none. The welcome tour opens the page at it (#405).
 */
export function PushSettings({ dense }: { dense?: boolean }) {
  const device = useDevicePush();
  const support = device.data?.support ?? 'hidden';
  const publicKey = usePushPublicKey(support === 'ready' || support === 'blocked');

  if (support === 'hidden') return null;
  if (support === 'install-first') {
    return (
      <ScrollAnchor id={anchors.notifications}>
        <Panel dense={dense} title={TITLE} hint="Pour savoir ce qui te concerne sans ouvrir l’app.">
          <Notice
            tone="info"
            message="Sur iPhone, les notifications marchent une fois PackSport sur l’écran d’accueil : touche Partager, puis « Sur l’écran d’accueil », et ouvre l’app depuis là."
          />
        </Panel>
      </ScrollAnchor>
    );
  }
  // No key: the server sends no push, a switch would lead nowhere.
  if (!publicKey.data) return null;
  return (
    <ScrollAnchor id={anchors.notifications}>
      <Panel dense={dense} title={TITLE} hint="Pour savoir ce qui te concerne sans ouvrir l’app.">
        {support === 'blocked' ? (
          <Blocked />
        ) : (
          <DeviceSwitch on={device.data?.on ?? false} publicKey={publicKey.data} />
        )}
      </Panel>
    </ScrollAnchor>
  );
}

/** The player refused once: a page may not ask again, only the browser's settings can allow it. */
function Blocked() {
  const howTo = pushEnvironment().ios
    ? 'Pour les réactiver : Réglages de l’iPhone → Notifications → PackSport.'
    : 'Pour les réactiver, ouvre les réglages du site (le cadenas à gauche de l’adresse) et autorise les notifications, puis reviens ici.';
  return (
    <View className="gap-3">
      <Toggle
        label="Notifications sur cet appareil"
        detail="Bloquées par le navigateur"
        icon="bell"
        value={false}
        onChange={() => undefined}
        disabled
      />
      <Notice tone="info" message={`Tu as refusé les notifications de PackSport. ${howTo}`} />
    </View>
  );
}

function DeviceSwitch({ on, publicKey }: { on: boolean; publicKey: string }) {
  const show = useToast();
  const turnOn = useTurnPushOn();
  const turnOff = useTurnPushOff();
  const test = useSendTestPush();
  const busy = turnOn.isPending || turnOff.isPending;
  // The switch follows the tap at once; the device query catches up once it is done.
  const value = turnOn.isPending ? true : turnOff.isPending ? false : on;

  const change = (next: boolean) => {
    if (!next) {
      turnOff.mutate();
      return;
    }
    // Asked here, in the tap itself: see useTurnPushOn.
    const permission = askPermission();
    turnOn.mutate(
      { permission, publicKey },
      {
        onSuccess: (result) => {
          if (result === 'failed') {
            show('Les notifications n’ont pas pu être activées. Réessaie.', 'error');
          }
        },
      },
    );
  };

  return (
    <View className="gap-3">
      <Toggle
        label="Notifications sur cet appareil"
        detail={value ? 'Activées sur ce téléphone ou cet ordinateur' : 'Désactivées ici'}
        icon="bell"
        value={value}
        onChange={change}
        disabled={busy}
      />
      {on && !busy ? (
        <>
          <Categories />
          <View className="self-start">
            <Button
              label="M’envoyer un test"
              icon="send"
              variant="secondary"
              size="sm"
              loading={test.isPending}
              onPress={() =>
                test.mutate(undefined, {
                  onSuccess: (devices) =>
                    devices
                      ? show('Notification envoyée.', 'success')
                      : show('La notification n’est pas partie. Réessaie plus tard.', 'error'),
                })
              }
            />
          </View>
        </>
      ) : null}
    </View>
  );
}

/** One switch per category, the same on every device of the player. */
function Categories() {
  const preferences = usePushPreferences(true);
  const setCategory = useSetPushCategory();
  const show = useToast();
  if (!preferences.data) return null;
  return (
    <View className="gap-2">
      <Text className="font-body-semibold text-sm text-ink-muted">Me prévenir pour</Text>
      {PUSH_CATEGORIES.map((category) => {
        const look = CATEGORY_LOOK[category];
        return (
          <Toggle
            key={category}
            label={look.label}
            detail={look.detail}
            icon={look.icon}
            value={preferences.data[category]}
            onChange={(on) =>
              setCategory.mutate(
                { category, on },
                { onError: () => show('Ce choix n’a pas pu être enregistré. Réessaie.', 'error') },
              )
            }
          />
        );
      })}
    </View>
  );
}
