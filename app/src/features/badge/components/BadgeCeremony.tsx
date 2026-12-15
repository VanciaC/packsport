import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { ThemeScope, useTheme } from '@/shared/theme';
import { Button, NATIVE_DRIVER, rayAngles, sparks, useReducedMotion } from '@/shared/ui';

import { isMythic, levelText, rarityText, TIER_LABELS, type Badge } from '../model/badges';
import { ceremony, showOf } from '../model/ceremony';
import { BadgeEmblem, emblemHeight } from './BadgeEmblem';
import { holo, metal, svgId } from './tierColors';

const FILL = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const;

/** How high the emblem falls from, in px. */
const FALL = 460;

/**
 * The badges I just unlocked (#315), one after the other on a night stage over "Badges", the
 * rarest last, then a recap of them all. "Tout voir" goes straight to the recap. The list is taken
 * once, as the ceremony opens: the page may refresh behind it.
 */
export function BadgeCeremony({
  badges,
  onClose,
}: {
  badges: Badge[];
  onClose: (shown: Badge[]) => void;
}) {
  const [{ played, all }] = useState(() => ceremony(badges));
  const [step, setStep] = useState(0);
  const recap = step >= played.length;
  const close = () => onClose(all);
  const next = () => (all.length === 1 ? close() : setStep((current) => current + 1));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <ThemeScope scheme="dark">
        <View className="flex-1 bg-on-highlight">
          {recap ? (
            <Recap badges={all} onClose={close} />
          ) : (
            <Reveal
              // Mounted again for each badge: its animations start over.
              key={step}
              badge={played[step]!}
              place={all.length > 1 ? `${step + 1} / ${played.length}` : null}
              last={all.length === 1}
              onNext={next}
              onSkip={all.length > 1 ? () => setStep(played.length) : null}
            />
          )}
        </View>
      </ThemeScope>
    </Modal>
  );
}

const value = (to = 0) => new Animated.Value(to);

/**
 * One badge: its emblem falls, still locked, lands, trembles as the light grows, bursts, and
 * stands there in its metal; its name lands like a stamp, then why I have it and what the app says
 * about it. A tap hurries to the end, the next one goes on. With reduced motion, it is simply shown.
 */
function Reveal({
  badge,
  place,
  last,
  onNext,
  onSkip,
}: {
  badge: Badge;
  place: string | null;
  last: boolean;
  onNext: () => void;
  onSkip: (() => void) | null;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const { height, width } = useWindowDimensions();
  const show = showOf(badge);
  const light = badge.tier ? metal(colors, badge.tier).base : colors.highlight;
  const mythic = isMythic(badge);
  // The second colour of the beams and the sparks, for the two highest.
  const second = mythic ? colors['mythic-hi'] : badge.tier === 'LEGEND' ? colors.gold : light;
  const rarity = rarityText(badge);
  // Room for the words on a small phone.
  const size = height < 680 ? 88 : 128;
  const [burst] = useState(() => sparks(show.sparks));
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const [v] = useState(() => ({
    fall: value(),
    land: value(),
    shake: value(),
    charge: value(),
    flash: value(),
    burst: value(),
    wave: value(),
    wave2: value(),
    quake: value(),
    pop: value(1),
    name: value(),
    words: value(),
    actions: value(),
    spin: value(),
    float: value(),
    rain: value(),
  }));

  /** Straight to the end: everything in place. */
  const finish = useCallback(() => {
    running.current?.stop();
    running.current = null;
    v.fall.setValue(1);
    v.shake.setValue(0);
    v.charge.setValue(1);
    v.flash.setValue(0);
    v.quake.setValue(0);
    v.pop.setValue(1);
    for (const each of [v.land, v.burst, v.wave, v.wave2, v.name, v.words, v.actions]) {
      each.setValue(1);
    }
    setOpen(true);
    setDone(true);
  }, [v]);

  useEffect(() => {
    if (reduced) {
      // Out of the effect itself: it changes what is shown.
      const now = setTimeout(finish, 0);
      return () => clearTimeout(now);
    }
    const to = (
      target: Animated.Value,
      toValue: number,
      duration: number,
      easing = Easing.linear,
    ) => Animated.timing(target, { toValue, duration, easing, useNativeDriver: NATIVE_DRIVER });
    const out = Easing.out(Easing.cubic);
    // Trembling wider and wider until it bursts.
    const trembles = Math.round(show.charge / 45);
    const tremble = Animated.sequence([
      ...Array.from({ length: trembles }, (_, index) =>
        to(v.shake, (index % 2 === 0 ? 1 : -1) * (0.25 + (0.75 * index) / trembles), 45),
      ),
      to(v.shake, 0, 30),
    ]);
    const before = Animated.sequence([
      Animated.delay(120),
      to(v.fall, 1, 380, Easing.in(Easing.quad)),
      Animated.parallel([to(v.land, 1, 420, out), to(v.charge, 1, show.charge), tremble]),
    ]);
    const after = Animated.parallel([
      Animated.sequence([to(v.flash, 1, 60), to(v.flash, 0, 480)]),
      to(v.burst, 1, 1000, out),
      to(v.wave, 1, 750, out),
      ...(show.waves > 1
        ? [Animated.sequence([Animated.delay(180), to(v.wave2, 1, 850, out)])]
        : []),
      ...(show.quake
        ? [Animated.sequence([1, -1, 0.7, -0.7, 0.4, -0.4, 0].map((at) => to(v.quake, at, 45)))]
        : []),
      ...(show.confetti > 0 ? [to(v.rain, 1, 4200)] : []),
      Animated.spring(v.pop, {
        toValue: 1,
        speed: 7,
        bounciness: 16,
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.delay(260),
        Animated.spring(v.name, {
          toValue: 1,
          speed: 16,
          bounciness: 10,
          useNativeDriver: NATIVE_DRIVER,
        }),
      ]),
      Animated.sequence([Animated.delay(620), to(v.words, 1, 320, out)]),
      Animated.sequence([Animated.delay(950), to(v.actions, 1, 260, out)]),
    ]);
    running.current = before;
    before.start(({ finished }) => {
      if (!finished) return;
      v.pop.setValue(1.7);
      setOpen(true);
      running.current = after;
      after.start(({ finished: ended }) => {
        if (ended) setDone(true);
      });
    });
    const idle = Animated.parallel([
      Animated.loop(to(v.spin, 1, 16000)),
      Animated.loop(
        Animated.sequence([
          to(v.float, 1, 1500, Easing.inOut(Easing.sin)),
          to(v.float, 0, 1500, Easing.inOut(Easing.sin)),
        ]),
      ),
    ]);
    idle.start();
    return () => {
      running.current?.stop();
      idle.stop();
    };
  }, [reduced, show, v, finish]);

  const across = <T extends number | string>(target: Animated.Value, from: T, until: T) =>
    target.interpolate({
      inputRange: [0, 1],
      outputRange: [from, until] as number[] | string[] as number[],
    });
  const advance = () => (done ? onNext() : finish());
  const ring = (wave: Animated.Value, scale: number) => (
    <Animated.View
      style={{
        position: 'absolute',
        width: 200,
        height: 200,
        left: -100,
        top: -100,
        borderRadius: 100,
        borderWidth: 5,
        borderColor: light,
        opacity: wave.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.9, 0] }),
        transform: [{ scale: across(wave, 0.3, scale) }],
      }}
    />
  );
  const heading = mythic
    ? 'Exploit mythique'
    : badge.level > 1
      ? 'Nouveau niveau'
      : 'Nouveau badge';

  return (
    <Pressable
      accessible={false}
      onPress={advance}
      style={FILL}
      className="items-center justify-center overflow-hidden px-5"
    >
      {/* Styled inline: className is not applied to Animated views. */}
      <Animated.View
        style={{
          width: '100%',
          maxWidth: 420,
          alignItems: 'center',
          transform: [
            { translateX: v.quake.interpolate({ inputRange: [-1, 1], outputRange: [-14, 14] }) },
          ],
        }}
      >
        <View className="flex-row items-center gap-3 pb-6">
          <Text
            className="font-display-bold text-lg uppercase tracking-widest"
            style={{ color: light }}
          >
            {heading}
          </Text>
          {place ? <Text className="font-display-bold text-lg text-ink-muted">{place}</Text> : null}
        </View>

        <View
          style={{ height: emblemHeight(size), justifyContent: 'center', alignItems: 'center' }}
        >
          {/* The light behind, from its middle: rays, shockwaves, sparks. */}
          <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%' }}>
            <Animated.View
              style={{
                opacity: across(v.charge, 0, open ? 1 : 0.5),
                transform: [{ rotate: across(v.spin, '0deg', '360deg') }],
              }}
            >
              <Beams count={show.rays} light={light} second={second} />
            </Animated.View>
            <Animated.View
              style={{
                position: 'absolute',
                width: size * 1.5,
                height: size * 1.5,
                left: -size * 0.75,
                top: -size * 0.75,
                borderRadius: size,
                backgroundColor: light,
                opacity: across(v.charge, 0, open ? 0.4 : 0.75),
                boxShadow: `0 0 ${size * 0.6}px ${size * 0.12}px ${light}`,
                transform: [{ scale: across(v.charge, 0.3, 0.75) }],
              }}
            />
            {/* The dust of the landing, then the waves of the burst. */}
            {open ? null : ring(v.land, 0.9)}
            {open ? ring(v.wave, 4) : null}
            {open && show.waves > 1 ? ring(v.wave2, 6) : null}
            {open
              ? burst.map((spark, index) => (
                  <Animated.View
                    key={index}
                    style={{
                      position: 'absolute',
                      width: spark.size,
                      height: spark.size,
                      left: -spark.size / 2,
                      top: -spark.size / 2,
                      borderRadius: 2,
                      backgroundColor: index % 2 === 0 ? second : light,
                      opacity: v.burst.interpolate({
                        inputRange: [0, 0.1, 1],
                        outputRange: [0, 1, 0],
                      }),
                      transform: [
                        { translateX: across(v.burst, 0, spark.x * 1.15) },
                        { translateY: across(v.burst, 0, spark.y * 1.15) },
                        { rotate: across(v.burst, '45deg', '225deg') },
                        { scale: across(v.burst, 1.5, 0.3) },
                      ],
                    }}
                  />
                ))
              : null}
          </View>

          <Animated.View
            style={{
              opacity: v.fall.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1] }),
              transform: [
                { translateY: across(v.fall, -FALL, 0) },
                { translateY: across(v.float, -4, 4) },
                { translateX: v.shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] }) },
                {
                  rotate: v.shake.interpolate({
                    inputRange: [-1, 1],
                    outputRange: ['-5deg', '5deg'],
                  }),
                },
                { scale: v.pop },
              ],
            }}
          >
            <BadgeEmblem badge={open ? badge : { ...badge, level: 0, tier: null }} size={size} />
          </Animated.View>
        </View>

        <View className="w-full items-center gap-3 pt-5" accessibilityLiveRegion="polite">
          <Animated.View
            style={{
              alignItems: 'center',
              opacity: v.name.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
              transform: [{ scale: across(v.name, 2.2, 1) }],
            }}
          >
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              className="text-center font-display text-4xl uppercase leading-[42px] text-ink"
            >
              {badge.title}
            </Text>
            <View
              accessible
              accessibilityLabel={levelText(badge)}
              className="mt-2 px-4 py-1"
              style={{ backgroundColor: light, transform: [{ skewX: '-12deg' }] }}
            >
              <Text className="font-display-bold text-base uppercase tracking-widest text-on-highlight">
                {mythic
                  ? TIER_LABELS.MYTHIC
                  : badge.tier
                    ? `${TIER_LABELS[badge.tier]} · ${badge.level} / ${badge.levels}`
                    : badge.secret
                      ? 'Badge secret'
                      : 'Débloqué'}
              </Text>
            </View>
          </Animated.View>

          <Animated.View
            style={{
              width: '100%',
              opacity: v.words,
              transform: [{ translateY: across(v.words, 16, 0) }],
            }}
          >
            <View className="items-center gap-3">
              {badge.reason ? (
                <Text className="text-center font-body-semibold text-base leading-6 text-ink">
                  {badge.reason}
                </Text>
              ) : null}
              {rarity ? (
                <Text className="text-center font-body-semibold text-sm text-highlight">
                  {rarity}
                </Text>
              ) : null}
              {badge.comment ? (
                // What the app says: its own voice, on a panel with the accent of its titles.
                <View
                  className="w-full flex-row gap-3 rounded-2xl border bg-surface px-4 py-3"
                  style={{ borderColor: light }}
                >
                  <View
                    className="w-1.5 self-stretch rounded-sm"
                    style={{ backgroundColor: light, transform: [{ skewX: '-12deg' }] }}
                  />
                  <Text className="flex-1 font-body text-base leading-6 text-ink">
                    {badge.comment}
                  </Text>
                </View>
              ) : null}
            </View>
          </Animated.View>

          <Animated.View
            pointerEvents={done ? 'auto' : 'none'}
            style={{ opacity: v.actions, marginTop: 8 }}
          >
            <View className="flex-row flex-wrap items-center justify-center gap-3">
              {onSkip ? (
                <Button label="Tout voir" variant="secondary" size="sm" onPress={onSkip} />
              ) : null}
              <Button label={last ? 'Voir ma vitrine' : 'Suivant'} size="sm" onPress={onNext} />
            </View>
          </Animated.View>
        </View>
      </Animated.View>

      {open && show.confetti > 0 && !reduced ? (
        <Confetti
          tints={
            mythic
              ? holo(colors)
              : [colors.gold, colors.legend, colors['legend-hi'], colors['gold-hi']]
          }
          count={show.confetti}
          fall={v.rain}
          width={width}
          height={height}
        />
      ) : null}

      {/* The flash of the burst, over everything. */}
      <Animated.View
        pointerEvents="none"
        style={[FILL, { backgroundColor: light, opacity: v.flash }]}
      />
    </Pressable>
  );
}

const BEAMS = 1800;

/**
 * Beams of light fanning out from the middle, bright there and fading away from it, so they light
 * up the night of the stage without greying it. For a legend, every other one is gold.
 */
function Beams({ count, light, second }: { count: number; light: string; second: string }) {
  const id = useId();
  const middle = BEAMS / 2;
  // Each bar of `rayAngles` crosses the middle: a beam on each side of it, of the same colour.
  const angles = rayAngles(count).flatMap((angle) => [angle, angle + 180]);
  const half = 360 / angles.length / 4;
  const at = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180;
    return `${middle + Math.cos(angle) * middle} ${middle + Math.sin(angle) * middle}`;
  };
  return (
    <View style={{ position: 'absolute', left: -middle, top: -middle }}>
      <Svg width={BEAMS} height={BEAMS}>
        <Defs>
          {[light, second].map((color, index) => (
            <RadialGradient
              key={index}
              id={svgId(id, `beam${index}`)}
              gradientUnits="userSpaceOnUse"
              cx={middle}
              cy={middle}
              r={middle}
            >
              <Stop offset="0" stopColor={color} stopOpacity={0.6} />
              <Stop offset="0.25" stopColor={color} stopOpacity={0.26} />
              <Stop offset="0.65" stopColor={color} stopOpacity={0.05} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {angles.map((angle, index) => (
          <Path
            key={angle}
            d={`M${middle} ${middle} L${at(angle - half)} L${at(angle + half)} Z`}
            fill={`url(#${svgId(id, `beam${Math.floor(index / 2) % 2}`)})`}
          />
        ))}
      </Svg>
    </View>
  );
}

/** Confetti raining over the stage for a legend or a feat, each piece on its own path. */
function Confetti({
  tints,
  count,
  fall,
  width,
  height,
}: {
  tints: string[];
  count: number;
  fall: Animated.Value;
  width: number;
  height: number;
}) {
  return (
    <View pointerEvents="none" style={FILL}>
      {Array.from({ length: count }, (_, index) => {
        // Spread without chance, so a piece keeps its path from one render to the next.
        const start = ((index * 61) % 100) / 100;
        const late = ((index * 37) % 40) / 100;
        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute',
              left: start * width,
              top: -20,
              width: 7,
              height: 12,
              borderRadius: 1,
              backgroundColor: tints[index % tints.length],
              transform: [
                {
                  translateY: fall.interpolate({
                    inputRange: [late, Math.min(1, late + 0.6)],
                    outputRange: [0, height + 40],
                    extrapolate: 'clamp',
                  }),
                },
                {
                  translateX: fall.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, index % 2 === 0 ? 34 : -34, 0],
                  }),
                },
                {
                  rotate: fall.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', `${index % 2 === 0 ? 900 : -720}deg`],
                  }),
                },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

/** Every badge just unlocked, the rarest first, popping in one after the other. */
function Recap({ badges, onClose }: { badges: Badge[]; onClose: () => void }) {
  const reduced = useReducedMotion();
  const [arrival] = useState(() => value());
  useEffect(() => {
    const animation = Animated.timing(arrival, {
      toValue: 1,
      duration: reduced ? 0 : 900,
      easing: Easing.out(Easing.quad),
      useNativeDriver: NATIVE_DRIVER,
    });
    animation.start();
    return () => animation.stop();
  }, [arrival, reduced]);
  return (
    <View className="flex-1 items-center justify-center gap-6 px-5 py-10">
      <View className="items-center">
        <Text className="font-display text-7xl leading-[80px] text-highlight">{badges.length}</Text>
        <Text
          accessibilityRole="header"
          className="font-display text-3xl uppercase leading-9 tracking-widest text-ink"
        >
          Badges débloqués
        </Text>
      </View>
      <ScrollView className="w-full max-w-xl grow-0" contentContainerClassName="items-center py-2">
        <View className="flex-row flex-wrap justify-center gap-x-3 gap-y-5">
          {badges.map((badge, index) => {
            const from = (Math.min(index, 11) / 12) * 0.7;
            return (
              <Animated.View
                key={badge.code ?? index}
                style={{
                  width: 96,
                  opacity: arrival.interpolate({
                    inputRange: [from, from + 0.2],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      scale: arrival.interpolate({
                        inputRange: [from, from + 0.2, from + 0.3],
                        outputRange: [0.3, 1.15, 1],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                }}
              >
                <View
                  accessible
                  accessibilityLabel={`${badge.title}, ${levelText(badge)}`}
                  className="items-center gap-1.5"
                >
                  <BadgeEmblem badge={badge} size={58} />
                  <Text
                    numberOfLines={2}
                    className="text-center font-body-semibold text-xs leading-4 text-ink"
                  >
                    {badge.title}
                  </Text>
                  <Text className="font-body text-xs text-ink-muted">
                    {badge.tier ? TIER_LABELS[badge.tier] : 'Débloqué'}
                  </Text>
                </View>
              </Animated.View>
            );
          })}
        </View>
      </ScrollView>
      <Button label="Voir ma vitrine" onPress={onClose} />
    </View>
  );
}
