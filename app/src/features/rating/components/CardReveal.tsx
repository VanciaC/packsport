import { useState, type ReactNode } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

/**
 * A new match card arrives face down (US-59, #188) and turns over on tap: a quarter turn shows
 * its edge, the face changes, a quarter turn back shows the card. The card itself is laid out
 * underneath from the start, so the back takes exactly its size and nothing moves when it turns.
 * With reduced motion, the card simply appears.
 */
export function CardReveal({
  hidden,
  subtitle,
  onReveal,
  children,
}: {
  /** True while the card has not been turned over. */
  hidden: boolean;
  /** Under "Nouvelle carte", e.g. "Ton match du 25 nov.". */
  subtitle?: string;
  /** Called once the player turns the card over. */
  onReveal: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [turn] = useState(() => new Animated.Value(0));
  // idle: at rest; closing: the back turns to its edge; opening: the card turns back to face.
  const [phase, setPhase] = useState<'idle' | 'closing' | 'opening'>('idle');
  const showBack = hidden ? phase !== 'opening' : phase === 'closing';

  const reveal = () => {
    if (phase !== 'idle') return;
    if (reduced) {
      onReveal();
      return;
    }
    setPhase('closing');
    Animated.timing(turn, { toValue: 1, duration: 180, useNativeDriver: NATIVE_DRIVER }).start(
      () => {
        // Edge on: change the face, then turn back.
        setPhase('opening');
        onReveal();
        Animated.spring(turn, {
          toValue: 0,
          speed: 14,
          bounciness: 8,
          useNativeDriver: NATIVE_DRIVER,
        }).start(() => setPhase('idle'));
      },
    );
  };

  const rotateY = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '90deg'] });
  return (
    <Animated.View style={{ transform: [{ perspective: 1000 }, { rotateY }] }}>
      <View style={{ opacity: showBack ? 0 : 1 }} pointerEvents={showBack ? 'none' : 'auto'}>
        {children}
      </View>
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Nouvelle carte${subtitle ? `, ${subtitle}` : ''}. Touche pour la retourner`}
          onPress={reveal}
          className="absolute inset-0 items-center justify-center gap-3 overflow-hidden rounded-[28px] border-4 border-brand bg-brand-dark p-6"
        >
          {/* Diagonal stripes, like the back of a trading card. */}
          <View
            pointerEvents="none"
            className="absolute -inset-20 opacity-20"
            style={{ transform: [{ rotate: '-24deg' }] }}
          >
            {Array.from({ length: 14 }, (_, index) => (
              <View key={index} className="mb-6 h-3 bg-brand" />
            ))}
          </View>
          <View className="h-16 w-16 items-center justify-center rounded-full bg-brand">
            <Icon name="card" size={32} color={colors['on-brand']} />
          </View>
          <Text className="font-display-bold text-2xl uppercase tracking-widest text-canvas">
            Nouvelle carte
          </Text>
          {subtitle ? <Text className="font-body text-sm text-canvas">{subtitle}</Text> : null}
          <View className="mt-2 rounded-full bg-brand px-4 py-2">
            <Text className="font-body-semibold text-sm text-on-brand">
              Touche pour la retourner
            </Text>
          </View>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
