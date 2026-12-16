import { Lock } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, NATIVE_DRIVER, usePressScale, useReducedMotion } from '@/shared/ui';

/** The height kept under the picture for the option's name, on two lines at most. */
export const NAME_HEIGHT = 40;
/** How long the mouse rests on an option before it tells more: passing over says nothing. */
const HOVER_MS = 300;

/**
 * One option of the editor (#319): its picture, its name. The one on the card has a yellow edge
 * and a tick that pops. A locked one is greyed, with a padlock: tapping it says how to get it.
 */
export function OptionTile({
  label,
  width,
  height,
  worn,
  locked = null,
  isNew = false,
  mythic = false,
  about = null,
  spoken,
  corner,
  onPress,
  children,
}: {
  label: string;
  width: number;
  /** Of the picture. */
  height: number;
  worn: boolean;
  /** What it takes to get it; null when it is mine. */
  locked?: string | null;
  isNew?: boolean;
  mythic?: boolean;
  /** Told over the picture while the mouse rests on it, or a finger stays down (#326). */
  about?: string | null;
  /** For screen readers, when two options may share their label. */
  spoken?: string;
  /** A button on the left corner, beside the option rather than in it (#320). */
  corner?: ReactNode;
  onPress: () => void;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const press = usePressScale(0.95);
  const [telling, setTelling] = useState(false);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tell = (after: number) => {
    if (!about) return;
    rest.current = setTimeout(() => setTelling(true), after);
  };
  const hush = () => {
    if (rest.current) clearTimeout(rest.current);
    setTelling(false);
  };
  useEffect(
    () => () => {
      if (rest.current) clearTimeout(rest.current);
    },
    [],
  );
  const edge = worn ? colors.brand : mythic ? colors.mythic : colors.line;
  return (
    <Animated.View style={[press.style, { width }]}>
      <Pressable
        {...press.handlers}
        onPressOut={() => {
          press.handlers.onPressOut?.();
          hush();
        }}
        onHoverIn={() => tell(HOVER_MS)}
        onHoverOut={hush}
        // Held down, it tells and is not chosen.
        onLongPress={about ? () => tell(0) : undefined}
        accessibilityHint={about ?? undefined}
        accessibilityRole="radio"
        accessibilityLabel={`${spoken ?? label}${isNew ? ', nouveau' : ''}${locked ? `, verrouillé : ${locked}` : ''}`}
        accessibilityState={{ checked: worn }}
        onPress={onPress}
        className="overflow-hidden rounded-2xl border-2 bg-canvas active:bg-raised"
        style={{ borderColor: edge }}
      >
        <View
          className="items-center justify-center overflow-hidden"
          // The border is inside the tile's width.
          style={{ height, width: width - 4 }}
        >
          {children}
          {telling ? (
            <View
              pointerEvents="none"
              className="absolute inset-x-1 bottom-0 rounded-xl border border-line bg-surface px-2 py-1.5"
            >
              <Text className="text-center font-body-medium text-xs leading-4 text-ink">
                {about}
              </Text>
            </View>
          ) : null}
        </View>
        <View className="justify-center px-1" style={{ height: NAME_HEIGHT }}>
          <Text
            numberOfLines={2}
            className={`text-center font-body-semibold text-[13px] leading-4 ${
              worn ? 'text-brand' : locked ? 'text-ink-muted' : 'text-ink'
            }`}
          >
            {label}
          </Text>
        </View>
        {worn ? <Tick /> : null}
        {locked ? (
          <View className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-surface">
            <Lock size={14} color={colors.ink} />
          </View>
        ) : null}
        {isNew && !worn && !corner ? (
          <View className="absolute left-2 top-2 h-2.5 w-2.5 rounded-full bg-danger" />
        ) : null}
      </Pressable>
      {corner}
    </Animated.View>
  );
}

function Tick() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: 1,
      speed: 18,
      bounciness: 14,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [scale, reduced]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 6,
        right: 6,
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.brand,
        transform: [{ scale }],
      }}
    >
      <Icon name="check" size={14} strokeWidth={3.5} color={colors['on-brand']} />
    </Animated.View>
  );
}
