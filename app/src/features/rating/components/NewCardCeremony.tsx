import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Pressable, Text, View } from 'react-native';

import { palette, ThemeScope, useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, useReducedMotion } from '@/shared/ui';

/** Sparks thrown out by the burst: one every 20°, at two distances so the ring looks alive. */
const SPARKS = Array.from({ length: 18 }, (_, index) => {
  const angle = (index * 20 * Math.PI) / 180;
  const distance = index % 2 === 0 ? 200 : 150;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    size: index % 3 === 0 ? 12 : 7,
  };
});

/** Light rays behind the card: each bar crosses the centre, so 12 bars give 24 rays. */
const RAYS = Array.from({ length: 12 }, (_, index) => index * 15);

/** A layer over the whole stage, centred: the rays and sparks hang from its middle. */
const CENTRE = {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  alignItems: 'center',
  justifyContent: 'center',
} as const;

const FILL = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const;

/**
 * The foil shine sweeping across the card: white, like light on a holographic trading card.
 * The card is the same yellow in both themes, so the shine is too: the light theme's surface.
 */
const SHINE = palette.light.surface;

type Phase = 'waiting' | 'charging' | 'revealed';

/** A band of light crossing a rounded card from left to right as `sweep` goes 0 → 1. */
function Shine({
  sweep,
  opacity,
  radius = 28,
  width = 70,
  travel = [-160, 480],
}: {
  sweep: Animated.Value;
  opacity: number;
  /** The corners of what it crosses: the card's by default, half the size for a disc. */
  radius?: number;
  /** The band's width, and where it starts and ends across: the card's by default. */
  width?: number;
  travel?: [number, number];
}) {
  return (
    <View pointerEvents="none" style={{ ...FILL, borderRadius: radius, overflow: 'hidden' }}>
      <Animated.View
        style={{
          position: 'absolute',
          top: -80,
          bottom: -80,
          width,
          left: 0,
          backgroundColor: SHINE,
          opacity,
          transform: [
            { translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: travel }) },
            { rotate: '20deg' },
          ],
        }}
      />
    </View>
  );
}

/**
 * The arrival of a new match card (US-59, #188), on its own stage over the app: the card
 * floats face down in a halo, rays turning behind it. Tap it: it shakes as it charges, a flash
 * bursts with sparks, the card turns over with a bounce, then the overall ring fills up, the
 * rating lands like a stamp that a glint crosses now and then, and a "Nouvelle carte" banner
 * slides in; "Voir ma carte" or a tap beside the card closes. With reduced motion, the card is
 * simply shown.
 *
 * Two things of the web to keep in mind here: a Modal is drawn outside the theme's view, so
 * ThemeScope brings the colours back (#45); and className is not applied to Animated views, so
 * those only carry inline styles and wrap a plain View for the classes.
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
    gleam: new Animated.Value(0),
    banner: new Animated.Value(0),
    shimmer: new Animated.Value(0),
    foil: new Animated.Value(0),
    wave: new Animated.Value(0),
  }));

  // Idle life while it waits: the card floats, the halo breathes, the rays turn.
  useEffect(() => {
    if (!visible || reduced) return;
    const wave = (value: Animated.Value, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: NATIVE_DRIVER,
          }),
        ]),
      );
    const idle = Animated.parallel([
      wave(values.float, 1400),
      wave(values.glow, 900),
      // A glint crossing the back every other second: something precious is under it.
      Animated.loop(
        Animated.sequence([
          Animated.timing(values.shimmer, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.delay(1300),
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

  // Once the card is turned over, a glint crosses the stamp now and then: the rating shines.
  useEffect(() => {
    if (phase !== 'revealed' || reduced) return;
    const gleam = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(values.gleam, {
          toValue: 1,
          duration: 650,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }),
        Animated.timing(values.gleam, { toValue: 0, duration: 0, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    gleam.start();
    return () => gleam.stop();
  }, [phase, reduced, values]);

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
        Animated.timing(values.wave, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }),
        // The foil catches the light twice once the card is still.
        Animated.sequence([
          Animated.delay(700),
          Animated.timing(values.foil, {
            toValue: 1,
            duration: 650,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: NATIVE_DRIVER,
          }),
          Animated.timing(values.foil, { toValue: 0, duration: 0, useNativeDriver: NATIVE_DRIVER }),
          Animated.delay(250),
          Animated.timing(values.foil, {
            toValue: 1,
            duration: 650,
            easing: Easing.inOut(Easing.quad),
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
      <ThemeScope>
        <View className="flex-1 items-center justify-center overflow-hidden">
          {/* The stage itself: a tap beside the card closes, once it is turned over (before, a
              tap beside it would skip the reveal). "Voir ma carte" stays the labelled way out. */}
          <Pressable
            accessible={false}
            onPress={phase === 'revealed' ? onClose : undefined}
            style={[FILL, { backgroundColor: stage }]}
          />

          {/* Rays turning behind the card, brighter once it is out. */}
          <View pointerEvents="none" style={CENTRE}>
            <Animated.View
              style={{
                width: 0,
                height: 0,
                opacity: faceUp ? 1 : 0.55,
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
                    width: 1600,
                    height: 40,
                    left: -800,
                    top: -20,
                    backgroundColor: highlight,
                    opacity: 0.09,
                    transform: [{ rotate: `${angle}deg` }],
                  }}
                />
              ))}
            </Animated.View>
          </View>

          {/* Sparks of the burst, and its shockwave ring. */}
          <View pointerEvents="none" style={CENTRE}>
            <View style={{ width: 0, height: 0 }}>
              <Animated.View
                style={{
                  position: 'absolute',
                  width: 200,
                  height: 200,
                  left: -100,
                  top: -100,
                  borderRadius: 100,
                  borderWidth: 6,
                  borderColor: highlight,
                  opacity: values.wave.interpolate({
                    inputRange: [0, 0.05, 1],
                    outputRange: [0, 0.9, 0],
                  }),
                  transform: [
                    {
                      scale: values.wave.interpolate({ inputRange: [0, 1], outputRange: [0.4, 4] }),
                    },
                  ],
                }}
              />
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
          </View>

          <Animated.View
            style={{
              width: 320,
              maxWidth: '86%',
              transform: [
                {
                  translateY: values.float.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-8, 8],
                  }),
                },
                {
                  translateX: values.shake.interpolate({
                    inputRange: [-1, 1],
                    outputRange: [-9, 9],
                  }),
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
              style={{
                position: 'absolute',
                top: -18,
                bottom: -18,
                left: -18,
                right: -18,
                borderRadius: 42,
                backgroundColor: highlight,
                opacity: values.glow.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.55] }),
                shadowColor: highlight,
                shadowOpacity: 1,
                shadowRadius: 48,
              }}
            />
            {/* Mounted again when it turns over: the overall ring fills up then, in view, rather
                than behind the back of the card. */}
            <View
              key={faceUp ? 'face' : 'back'}
              style={{ opacity: faceUp ? 1 : 0 }}
              pointerEvents={faceUp ? 'auto' : 'none'}
            >
              {children}
              {faceUp ? <Shine sweep={values.foil} opacity={0.55} /> : null}
            </View>
            {faceUp ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Nouvelle carte${subtitle ? `, ${subtitle}` : ''}. Touche pour la révéler`}
                onPress={reveal}
                style={[FILL, { backgroundColor: highlight, borderColor: stage }]}
                className="items-center justify-center gap-3 overflow-hidden rounded-[28px] border-4 p-6"
              >
                {/* Diagonal stripes, like the back of a trading card. */}
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: -120,
                    bottom: -120,
                    left: -120,
                    right: -120,
                    transform: [{ rotate: '-24deg' }],
                  }}
                >
                  {Array.from({ length: 24 }, (_, index) => (
                    <View
                      key={index}
                      style={{ height: 12, marginBottom: 20, backgroundColor: stage, opacity: 0.1 }}
                    />
                  ))}
                </View>
                <View
                  className="h-20 w-20 items-center justify-center rounded-full"
                  style={{ backgroundColor: stage }}
                >
                  <Icon name="trophy" size={40} color={highlight} />
                </View>
                <Text
                  className="text-center font-display text-4xl uppercase leading-9 tracking-widest"
                  style={{ color: stage }}
                >
                  {'Nouvelle\ncarte'}
                </Text>
                {subtitle ? (
                  <Text className="font-body-semibold text-sm" style={{ color: stage }}>
                    {subtitle}
                  </Text>
                ) : null}
                <Shine sweep={values.shimmer} opacity={0.4} />
              </Pressable>
            )}

            {/* The rating, landing like a stamp in the corner. */}
            {faceUp && rating ? (
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  right: -20,
                  top: -24,
                  opacity: values.stamp.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: [0, 1, 1],
                  }),
                  transform: [
                    { rotate: '-12deg' },
                    {
                      scale: values.stamp.interpolate({
                        inputRange: [0, 1],
                        outputRange: [2.8, 1],
                      }),
                    },
                  ],
                }}
              >
                <View
                  className="h-24 w-24 items-center justify-center rounded-full border-4"
                  style={{
                    backgroundColor: stage,
                    borderColor: highlight,
                    // A yellow glow around it, like the halo of the card.
                    shadowColor: highlight,
                    shadowOpacity: 0.7,
                    shadowRadius: 18,
                    shadowOffset: { width: 0, height: 0 },
                  }}
                >
                  <Text className="font-display text-4xl" style={{ color: highlight }}>
                    {rating}
                  </Text>
                  <Text
                    className="font-body-semibold text-[10px] uppercase tracking-widest"
                    style={{ color: highlight }}
                  >
                    Note
                  </Text>
                  <Shine
                    sweep={values.gleam}
                    opacity={0.5}
                    radius={48}
                    width={26}
                    travel={[-50, 120]}
                  />
                </View>
              </Animated.View>
            ) : null}
          </Animated.View>

          <View pointerEvents="box-none" className="mt-10 min-h-[132px] items-center gap-3">
            {phase === 'waiting' ? (
              <Text className="font-body-semibold text-base" style={{ color: highlight }}>
                Touche la carte pour la révéler
              </Text>
            ) : null}
            {phase === 'revealed' ? (
              <Animated.View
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
                <View className="items-center gap-3">
                  <View
                    className="px-6 py-1.5"
                    style={{ backgroundColor: highlight, transform: [{ skewX: '-12deg' }] }}
                  >
                    <Text
                      className="font-display text-3xl uppercase tracking-widest"
                      style={{ color: stage }}
                    >
                      Nouvelle carte
                    </Text>
                  </View>
                  {subtitle ? (
                    <Text className="font-body text-sm" style={{ color: highlight }}>
                      {subtitle}
                    </Text>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={onClose}
                    className="mt-1 rounded-full border-2 px-6 py-2.5 active:opacity-80"
                    style={{ borderColor: highlight }}
                  >
                    <Text className="font-body-semibold text-sm" style={{ color: highlight }}>
                      Voir ma carte
                    </Text>
                  </Pressable>
                </View>
              </Animated.View>
            ) : null}
          </View>

          {/* The flash of the burst, over everything. */}
          <Animated.View
            pointerEvents="none"
            style={[FILL, { backgroundColor: highlight, opacity: values.flash }]}
          />
        </View>
      </ThemeScope>
    </Modal>
  );
}
