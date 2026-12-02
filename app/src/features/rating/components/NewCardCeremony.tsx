import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

/** Sparks thrown out by the burst: one every 20°, at two distances so the ring looks alive. */
const SPARKS = Array.from({ length: 18 }, (_, index) => {
  const angle = (index * 20 * Math.PI) / 180;
  const distance = index % 2 === 0 ? 190 : 140;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: index % 3 === 0 ? 10 : 6,
  };
});

/** Light rays behind the card: each bar crosses the centre, so 12 bars give 24 rays. */
const RAYS = Array.from({ length: 12 }, (_, index) => index * 15);

type Phase = 'waiting' | 'charging' | 'revealed';

/**
 * The arrival of a new match card (US-59, #188), on its own stage over the app: the card
 * floats face down in a halo, rays turning behind it. Tap it: it shakes as it charges, a flash
 * bursts with sparks, the card turns over with a bounce, then the rating lands like a stamp and
 * a "Nouvelle carte" banner slides in. With reduced motion, the card is simply shown.
 */
export function NewCardCeremony({
  visible,
  subtitle,
  rating,
  onReveal,
  onClose,
  children,
}: {
  visible: boolean;
  /** Under the banner, e.g. "Ton match du 25 nov.". */
  subtitle?: string;
  /** The overall rating of the match, as the card writes it ("7.4"); null while hidden (RG-09). */
  rating: string | null;
  /** The card is turned over: it is no longer news. */
  onReveal: () => void;
  /** "Voir ma carte": back to the page. */
  onClose: () => void;
  /** The card's face. */
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('waiting');
  const [faceUp, setFaceUp] = useState(false);
  const [values] = useState(() => ({
    float: new Animated.Value(0),
    glow: new Animated.Value(0),
    spin: new Animated.Value(0),
    shake: new Animated.Value(0),
    scale: new Animated.Value(1),
    turn: new Animated.Value(0),
    flash: new Animated.Value(0),
    burst: new Animated.Value(0),
    stamp: new Animated.Value(0),
    banner: new Animated.Value(0),
  }));

  // Idle life while it waits: the card floats, the halo breathes, the rays turn.
  useEffect(() => {
    if (!visible || reduced) return;
    const idle = Animated.parallel([
      Animated.loop(
        Animated.sequence([
          Animated.timing(values.float, {
            toValue: 1,
            duration: 1400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.timing(values.float, {
            toValue: 0,
            duration: 1400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(values.glow, {
            toValue: 1,
            duration: 900,
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.timing(values.glow, {
            toValue: 0,
            duration: 900,
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
      ),
      Animated.loop(
        Animated.timing(values.spin, {
          toValue: 1,
          duration: 14000,
          easing: Easing.linear,
          useNativeDriver: NATIVE_DRIVER,
        }),
      ),
    ]);
    idle.start();
    return () => idle.stop();
  }, [visible, reduced, values]);

  const reveal = () => {
    if (phase !== 'waiting') return;
    if (reduced) {
      setFaceUp(true);
      setPhase('revealed');
      values.stamp.setValue(1);
      values.banner.setValue(1);
      onReveal();
      return;
    }
    setPhase('charging');
    const shake = (toValue: number) =>
      Animated.timing(values.shake, { toValue, duration: 45, useNativeDriver: NATIVE_DRIVER });
    Animated.parallel([
      Animated.sequence([shake(1), shake(-1), shake(1), shake(-1), shake(1), shake(-1), shake(0)]),
      Animated.timing(values.scale, {
        toValue: 0.9,
        duration: 320,
        useNativeDriver: NATIVE_DRIVER,
      }),
      // Edge on at the end of the charge: the face changes behind the flash.
      Animated.sequence([
        Animated.delay(200),
        Animated.timing(values.turn, { toValue: 1, duration: 120, useNativeDriver: NATIVE_DRIVER }),
      ]),
    ]).start(() => {
      setFaceUp(true);
      setPhase('revealed');
      onReveal();
      Animated.parallel([
        Animated.sequence([
          Animated.timing(values.flash, {
            toValue: 1,
            duration: 70,
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.timing(values.flash, {
            toValue: 0,
            duration: 520,
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
        Animated.timing(values.burst, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.spring(values.turn, {
          toValue: 0,
          speed: 10,
          bounciness: 10,
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.spring(values.scale, {
          toValue: 1,
          speed: 8,
          bounciness: 16,
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.delay(350),
          Animated.spring(values.stamp, {
            toValue: 1,
            speed: 14,
            bounciness: 12,
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
        Animated.sequence([
          Animated.delay(550),
          Animated.timing(values.banner, {
            toValue: 1,
            duration: 380,
            easing: Easing.out(Easing.back(1.6)),
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
      ]).start();
    });
  };

  const highlight = colors.highlight;
  const stage = colors['on-highlight'];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center overflow-hidden">
        <View className="absolute inset-0" style={{ backgroundColor: stage, opacity: 0.95 }} />

        {/* Rays turning behind the card, brighter once it is out. */}
        <Animated.View
          pointerEvents="none"
          className="absolute"
          style={{
            opacity: faceUp ? 0.9 : 0.45,
            transform: [
              {
                rotate: values.spin.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '360deg'],
                }),
              },
            ],
          }}
        >
          {RAYS.map((angle) => (
            <View
              key={angle}
              style={{
                position: 'absolute',
                width: 1400,
                height: 34,
                left: -700,
                top: -17,
                backgroundColor: highlight,
                opacity: 0.08,
                transform: [{ rotate: `${angle}deg` }],
              }}
            />
          ))}
        </Animated.View>

        {/* Sparks of the burst. */}
        <View pointerEvents="none" className="absolute">
          {SPARKS.map((spark, index) => (
            <Animated.View
              key={index}
              style={{
                position: 'absolute',
                width: spark.size,
                height: spark.size,
                left: -spark.size / 2,
                top: -spark.size / 2,
                borderRadius: spark.size,
                backgroundColor: highlight,
                opacity: values.burst.interpolate({
                  inputRange: [0, 0.1, 1],
                  outputRange: [0, 1, 0],
                }),
                transform: [
                  {
                    translateX: values.burst.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, spark.x],
                    }),
                  },
                  {
                    translateY: values.burst.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, spark.y],
                    }),
                  },
                  {
                    scale: values.burst.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1.4, 0.3],
                    }),
                  },
                ],
              }}
            />
          ))}
        </View>

        <Animated.View
          style={{
            width: 320,
            maxWidth: '86%',
            transform: [
              {
                translateY: values.float.interpolate({ inputRange: [0, 1], outputRange: [-8, 8] }),
              },
              {
                translateX: values.shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] }),
              },
              {
                rotate: values.shake.interpolate({
                  inputRange: [-1, 1],
                  outputRange: ['-3deg', '3deg'],
                }),
              },
              { scale: values.scale },
              { perspective: 1000 },
              {
                rotateY: values.turn.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '90deg'],
                }),
              },
            ],
          }}
        >
          {/* The halo, breathing. */}
          <Animated.View
            pointerEvents="none"
            className="absolute -inset-5 rounded-[40px]"
            style={{
              backgroundColor: highlight,
              opacity: values.glow.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.42] }),
              shadowColor: highlight,
              shadowOpacity: 1,
              shadowRadius: 40,
            }}
          />
          <View style={{ opacity: faceUp ? 1 : 0 }} pointerEvents={faceUp ? 'auto' : 'none'}>
            {children}
          </View>
          {faceUp ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Nouvelle carte${subtitle ? `, ${subtitle}` : ''}. Touche pour la révéler`}
              onPress={reveal}
              className="absolute inset-0 items-center justify-center gap-3 overflow-hidden rounded-[28px] border-4 bg-highlight p-6"
              style={{ borderColor: stage }}
            >
              {/* Diagonal stripes, like the back of a trading card. */}
              <View
                pointerEvents="none"
                className="absolute -inset-24"
                style={{ transform: [{ rotate: '-24deg' }] }}
              >
                {Array.from({ length: 16 }, (_, index) => (
                  <View
                    key={index}
                    className="mb-5 h-3"
                    style={{ backgroundColor: stage, opacity: 0.12 }}
                  />
                ))}
              </View>
              <View
                className="h-20 w-20 items-center justify-center rounded-full"
                style={{ backgroundColor: stage }}
              >
                <Icon name="trophy" size={40} color={highlight} />
              </View>
              <Text className="text-center font-display text-4xl uppercase leading-9 tracking-widest text-on-highlight">
                {'Nouvelle\ncarte'}
              </Text>
              {subtitle ? (
                <Text className="font-body-semibold text-sm text-on-highlight">{subtitle}</Text>
              ) : null}
            </Pressable>
          )}

          {/* The rating, landing like a stamp in the corner. */}
          {faceUp && rating ? (
            <Animated.View
              pointerEvents="none"
              className="absolute -right-5 -top-6 h-24 w-24 items-center justify-center rounded-full border-4"
              style={{
                backgroundColor: stage,
                borderColor: highlight,
                opacity: values.stamp.interpolate({
                  inputRange: [0, 0.3, 1],
                  outputRange: [0, 1, 1],
                }),
                transform: [
                  { rotate: '-12deg' },
                  {
                    scale: values.stamp.interpolate({ inputRange: [0, 1], outputRange: [2.8, 1] }),
                  },
                ],
              }}
            >
              <Text className="font-display text-4xl text-highlight">{rating}</Text>
              <Text className="font-body-semibold text-[10px] uppercase tracking-widest text-highlight">
                Note
              </Text>
            </Animated.View>
          ) : null}
        </Animated.View>

        <View className="mt-10 min-h-[132px] items-center gap-3">
          {phase === 'waiting' ? (
            <Text className="font-body-semibold text-base text-highlight">
              Touche la carte pour la révéler
            </Text>
          ) : null}
          {phase === 'revealed' ? (
            <Animated.View
              className="items-center gap-3"
              style={{
                opacity: values.banner,
                transform: [
                  {
                    translateX: values.banner.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-320, 0],
                    }),
                  },
                ],
              }}
            >
              <View
                className="bg-highlight px-6 py-1.5"
                style={{ transform: [{ skewX: '-12deg' }] }}
              >
                <Text className="font-display text-3xl uppercase tracking-widest text-on-highlight">
                  Nouvelle carte
                </Text>
              </View>
              {subtitle ? (
                <Text className="font-body text-sm text-highlight">{subtitle}</Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                className="mt-1 rounded-full border-2 px-6 py-2.5 active:opacity-80"
                style={{ borderColor: highlight }}
              >
                <Text className="font-body-semibold text-sm text-highlight">Voir ma carte</Text>
              </Pressable>
            </Animated.View>
          ) : null}
        </View>

        {/* The flash of the burst, over everything. */}
        <Animated.View
          pointerEvents="none"
          className="absolute inset-0"
          style={{ backgroundColor: highlight, opacity: values.flash }}
        />
      </View>
    </Modal>
  );
}
