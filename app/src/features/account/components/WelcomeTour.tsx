import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, findNodeHandle, Modal, Platform, Text, View } from 'react-native';

import { usePushOffer } from '@/features/notification';
import { anchors } from '@/shared/links';
import { ThemeScope, useTheme } from '@/shared/theme';
import { Button, focusParams, Icon } from '@/shared/ui';

import { useTip } from '../api/useTip';
import { tourSteps } from '../model/tips';

/**
 * The welcome tour (#371): four steps over a darkened page, how a player's card comes to life. "Passer",
 * or Escape on the web, closes it at any step; the last one ends on "C'est parti". The focus moves
 * to each step's title, so a screen reader reads it.
 * Where this device can still turn notifications on, a fifth step offers it (#405): it leads to
 * the switch in "Réglages", the only place that asks the browser's permission.
 */
export function WelcomeTour({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const heading = useRef<ComponentRef<typeof Text>>(null);
  const steps = tourSteps(usePushOffer());
  // The offer may go while its step shows: back to the step before.
  const shown = Math.min(index, steps.length - 1);
  const step = steps[shown];
  const last = shown === steps.length - 1;

  useEffect(() => {
    if (!visible) return;
    if (Platform.OS === 'web') {
      (heading.current as unknown as HTMLElement | null)?.focus();
      return;
    }
    const node = findNodeHandle(heading.current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  }, [visible, shown]);

  const close = () => {
    onClose();
    // Back to the first step for the next time it opens (replayed from "Comment ça marche ?").
    setIndex(0);
  };

  const openPushSettings = () => {
    close();
    router.push({ pathname: '/profile', params: focusParams(anchors.notifications) });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
      <ThemeScope>
        <View className="flex-1 items-center justify-center bg-canvas/80 p-4">
          <View
            accessibilityViewIsModal
            className="w-full max-w-md gap-5 rounded-2xl border-2 border-brand bg-surface p-6"
          >
            <Text className="font-body-semibold text-xs uppercase tracking-widest text-ink-muted">
              Bienvenue sur PackSport · {shown + 1}/{steps.length}
            </Text>
            <View className="items-center gap-4">
              <View className="h-20 w-20 items-center justify-center rounded-full bg-brand">
                <Icon name={step.icon} color={colors['on-brand']} size={40} />
              </View>
              <Text
                ref={heading}
                {...(Platform.OS === 'web' ? { tabIndex: -1 } : {})}
                accessibilityRole="header"
                className="text-center font-display-bold text-3xl uppercase text-ink outline-none"
              >
                {step.title}
              </Text>
              <Text className="text-center font-body text-base leading-6 text-ink-muted">
                {step.text}
              </Text>
            </View>
            {/* Where the player is in the tour; the "1/5" above says it to screen readers. */}
            <View
              className="flex-row justify-center gap-2"
              importantForAccessibility="no-hide-descendants"
            >
              {steps.map((item, i) => (
                <View
                  key={item.title}
                  className={`h-2 rounded-full ${i === shown ? 'w-6 bg-brand' : 'w-2 bg-line'}`}
                />
              ))}
            </View>
            {step.offersPush ? (
              // One above the other: side by side, they don't fit on a phone.
              <View className="gap-3">
                <Button label="Activer les notifications" size="sm" onPress={openPushSettings} />
                <Button label="Plus tard" variant="secondary" size="sm" onPress={close} />
              </View>
            ) : (
              <View className="flex-row justify-between gap-3">
                {last ? (
                  <View />
                ) : (
                  <Button label="Passer" variant="secondary" size="sm" onPress={close} />
                )}
                <Button
                  label={last ? 'C’est parti' : 'Suivant'}
                  size="sm"
                  onPress={() => (last ? close() : setIndex(shown + 1))}
                />
              </View>
            )}
          </View>
        </View>
      </ThemeScope>
    </Modal>
  );
}

/** Shows the welcome tour once to each player, the first time they come in after signing up. */
export function WelcomeTourOnce() {
  const { visible, dismiss } = useTip('WELCOME', null);
  return <WelcomeTour visible={visible} onClose={dismiss} />;
}
