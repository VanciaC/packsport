import { useEffect, useRef, type ComponentRef } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';

/**
 * A tip next to the element it explains (#371): a bubble in the page's flow, its point turned up to
 * the element above it or down to the one below. Not an overlay: it scrolls with what it points at
 * and never hides it. When it shows, the screen reader's focus moves to it; "J'ai compris" closes
 * it, and so does Escape on the web.
 */
export function TipBubble({
  title,
  message,
  point = 'up',
  onClose,
}: {
  title: string;
  message: string;
  /** Where the element it explains is: above the bubble or below it. */
  point?: 'up' | 'down';
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const box = useRef<ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (Platform.OS === 'web') {
      // react-native-web renders a View as a DOM element.
      (box.current as unknown as HTMLElement | null)?.focus();
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }
    const node = findNodeHandle(box.current);
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
    return undefined;
  }, [onClose]);

  const arrow = (
    <View
      className={`h-3 w-3 rotate-45 self-center bg-brand ${point === 'up' ? '-mb-1.5' : '-mt-1.5'}`}
    />
  );
  return (
    <View className="w-full max-w-md self-center">
      {point === 'up' ? arrow : null}
      <View
        ref={box}
        // Focusable on the web for the focus to land on it; tabIndex -1 keeps it out of the Tab order.
        {...(Platform.OS === 'web' ? { tabIndex: -1 } : {})}
        accessible
        accessibilityRole="alert"
        accessibilityLabel={`Astuce : ${title}. ${message}`}
        className="flex-row items-start gap-3 rounded-2xl bg-brand p-4 outline-none"
      >
        <Icon name="spark" color={colors['on-brand']} size={20} />
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-display-bold text-lg uppercase leading-5 text-on-brand">
            {title}
          </Text>
          <Text className="font-body text-sm leading-5 text-on-brand">{message}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            hitSlop={8}
            className="mt-1 self-end rounded-full bg-on-brand px-3 py-1.5"
          >
            <Text className="font-body-bold text-sm text-brand">J’ai compris</Text>
          </Pressable>
        </View>
      </View>
      {point === 'down' ? arrow : null}
    </View>
  );
}
