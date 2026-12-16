import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, Text } from 'react-native';

import { useTheme } from '@/shared/theme';

import { Icon } from './Icon';
import { NATIVE_DRIVER, useReducedMotion } from './motion';

const TRACK = { width: 52, height: 30 };
const THUMB = 22;
const INSET = (TRACK.height - THUMB) / 2;

/**
 * A labelled on/off switch, e.g. "Afficher sur ma carte" (redrawn in #326). The whole line is the
 * target, not only the switch. On: the brand's colour, and a tick on the thumb, so the state never
 * rests on colour alone. Off: an empty outline.
 */
export function Toggle({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [slide] = useState(() => new Animated.Value(value ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      slide.setValue(value ? 1 : 0);
      return;
    }
    Animated.spring(slide, {
      toValue: value ? 1 : 0,
      speed: 22,
      bounciness: 7,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [value, reduced, slide]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      {...spaceBar(() => onChange(!value), disabled)}
      className={`min-h-11 flex-row items-center justify-between gap-3 ${disabled ? 'opacity-50' : ''}`}
    >
      <Text className="shrink font-body text-sm text-ink">{label}</Text>
      {/* Styled inline: className is not applied to Animated views. */}
      <Animated.View
        style={{
          ...TRACK,
          flexShrink: 0,
          borderRadius: TRACK.height / 2,
          borderWidth: 2,
          borderColor: value ? colors.brand : colors['ink-muted'],
          backgroundColor: value ? colors.brand : 'transparent',
        }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            top: INSET - 2,
            left: INSET - 2,
            width: THUMB,
            height: THUMB,
            borderRadius: THUMB / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: value ? colors['on-brand'] : colors['ink-muted'],
            transform: [
              {
                translateX: slide.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, TRACK.width - THUMB - 2 * INSET],
                }),
              },
            ],
          }}
        >
          {value ? <Icon name="check" size={13} strokeWidth={3.5} color={colors.brand} /> : null}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

/** On the web, a switch answers the space bar too; React Native Web only gives it Enter. */
function spaceBar(onPress: () => void, disabled: boolean): object {
  if (Platform.OS !== 'web' || disabled) return {};
  return {
    onKeyDown: (event: { key: string; preventDefault: () => void }) => {
      if (event.key !== ' ') return;
      event.preventDefault();
      onPress();
    },
  };
}
