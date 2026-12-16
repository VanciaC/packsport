import { Animated, Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, usePressScale, type IconName } from '@/shared/ui';

export type EditorTool = {
  icon: IconName;
  label: string;
  /** For screen readers, when the label alone is too short. */
  spoken?: string;
  disabled?: boolean;
  onPress: () => void;
};

/**
 * The tools of the editor in one bar (#326): each its picture and its name, like the categories. On
 * a phone the bar stands over the card's right side, pictures alone.
 */
export function EditorTools({ tools, wide }: { tools: readonly EditorTool[]; wide: boolean }) {
  return (
    <View
      accessibilityRole="toolbar"
      accessibilityLabel="Outils"
      className={`self-center rounded-[20px] border border-line bg-surface ${
        wide ? 'flex-row p-1' : 'p-0.5'
      }`}
    >
      {tools.map((tool) => (
        <Tool key={tool.icon} {...tool} wide={wide} />
      ))}
    </View>
  );
}

function Tool({
  icon,
  label,
  spoken = label,
  disabled = false,
  onPress,
  wide,
}: EditorTool & { wide: boolean }) {
  const { colors } = useTheme();
  const press = usePressScale(0.92);
  return (
    <Animated.View style={press.style}>
      <Pressable
        {...press.handlers}
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        className={`items-center justify-center gap-1 rounded-2xl hover:bg-raised active:bg-raised ${
          wide ? 'h-14 w-[116px]' : 'h-11 w-11'
        } ${disabled ? 'opacity-40' : ''}`}
      >
        <Icon name={icon} size={wide ? 21 : 20} strokeWidth={2.2} color={colors.ink} />
        {wide ? <Text className="font-body-semibold text-xs text-ink">{label}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}
