import { router } from 'expo-router';
import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, usePressScale } from '@/shared/ui';

/**
 * "Personnaliser ma carte" (#327): straight to the card editor, where the title is chosen with the
 * rest of the card. It says what is found there, so nobody looks for the title in the settings.
 */
export function CardLookButton() {
  const { colors } = useTheme();
  const press = usePressScale(0.98);
  return (
    <Animated.View style={press.style}>
      <Pressable
        {...press.handlers}
        accessibilityRole="link"
        accessibilityLabel="Personnaliser ma carte"
        accessibilityHint="Cadre, fond, aura, couleurs et titre"
        onPress={() => router.push('/card-look')}
        className="min-h-16 flex-row items-center gap-3 rounded-2xl bg-brand px-4 py-3 hover:opacity-90"
      >
        <Icon name="crest" color={colors['on-brand']} size={28} />
        <View className="min-w-0 flex-1">
          <Text className="font-display-bold text-lg uppercase tracking-wide text-on-brand">
            Personnaliser ma carte
          </Text>
          <Text className="font-body text-xs text-on-brand">
            Cadre, fond, aura, couleurs et titre
          </Text>
        </View>
        <Icon name="chevron-right" color={colors['on-brand']} size={20} />
      </Pressable>
    </Animated.View>
  );
}
