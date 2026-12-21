import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Icon, type IconName, Stepper } from '@/shared/ui';

import { statIcon } from '../model/matchSheet';

/**
 * What is left to share out (#294), above the players: for each stat, its icon, how many are
 * given out of the side's goals and a gauge, green once all are given, red past the score.
 * With `onSelect` (#344, on a phone), the tiles are also the switch between the stats: the
 * players' counters are those of the `selected` one, outlined.
 */
export function StatBudget({
  budget,
  labelOf,
  selected,
  onSelect,
}: {
  budget: readonly { code: string; used: number; total: number }[];
  labelOf: (code: string) => string;
  selected?: string;
  onSelect?: (code: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      className="flex-row gap-2"
      accessibilityRole={onSelect ? 'radiogroup' : undefined}
      accessibilityLabel={onSelect ? 'Statistique à saisir' : undefined}
    >
      {budget.map(({ code, used, total }) => {
        const icon = statIcon(code);
        const over = used > total;
        const full = total > 0 && used === total;
        const fill = over ? 'bg-danger' : full ? 'bg-success' : 'bg-brand';
        const picked = onSelect !== undefined && code === selected;
        return (
          <Pressable
            key={code}
            disabled={!onSelect}
            onPress={onSelect ? () => onSelect(code) : undefined}
            accessibilityRole={onSelect ? 'radio' : undefined}
            aria-checked={onSelect ? picked : undefined}
            className={`min-w-0 flex-1 gap-1.5 rounded-xl border-2 bg-raised px-3 py-2 ${
              picked ? 'border-brand' : 'border-transparent'
            } ${onSelect && !picked ? 'opacity-70 active:opacity-100' : ''}`}
          >
            <View className="flex-row items-center gap-1.5">
              {icon ? <Icon name={icon} size={16} color={colors.brand} /> : null}
              <Text className="min-w-0 flex-1 font-body-bold text-[11px] uppercase tracking-wider text-ink-muted">
                {labelOf(code)}
              </Text>
              <Text
                className={`font-display text-lg ${over ? 'text-danger' : full ? 'text-success' : 'text-ink'}`}
              >
                {used}
                <Text className="text-sm text-ink-muted"> / {total}</Text>
              </Text>
            </View>
            <View className="h-1.5 overflow-hidden rounded-full bg-canvas">
              <View
                className={`h-full rounded-full ${fill}`}
                style={{ width: `${total > 0 ? Math.min(100, (used / total) * 100) : 0}%` }}
              />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * One stat of one player (#294): a tile with the stat's icon and name, and its counter, so each
 * − and + says what it counts. Lit once the player has some.
 */
export function StatCounter({
  code,
  label,
  player,
  value,
  max,
  onChange,
}: {
  code: string;
  label: string;
  player: string;
  value: number | null;
  max: number;
  onChange: (value: number) => void;
}) {
  const { colors } = useTheme();
  const icon = statIcon(code);
  const some = (value ?? 0) > 0;
  return (
    <View
      className={`min-w-0 flex-1 flex-row items-center justify-between gap-1 rounded-xl border py-1 pl-2.5 pr-1.5 ${
        some ? 'border-brand bg-brand-soft' : 'border-line bg-surface'
      }`}
    >
      <View className="min-w-0 shrink flex-row items-center gap-1.5">
        {icon ? (
          <Icon name={icon} size={16} color={some ? colors.brand : colors['ink-muted']} />
        ) : null}
        <Text
          className={`font-body-bold text-[10px] uppercase leading-3 tracking-wider ${
            some ? 'text-brand' : 'text-ink-muted'
          }`}
        >
          {label}
        </Text>
      </View>
      <Stepper
        label={`${label} de ${player}`}
        value={value}
        onChange={onChange}
        max={max}
        size="sm"
        quiet
      />
    </View>
  );
}

/**
 * What else the manager can do for a player whose stats they don't know (#373): ask the player,
 * or say nobody knows. Slanted blocks like every button of the app, but neutral: they repeat on
 * every row, so they stay behind the one button that saves. Once asked, "Demande envoyée" takes
 * the button's place, so it never seems to be missing.
 */
export function PlayerActions({
  player,
  asked = false,
  asking,
  onAsk,
  onForget,
}: {
  player: string;
  /** Asked already, no answer yet. */
  asked?: boolean;
  /** A request is being sent. */
  asking: boolean;
  /** Undefined when the player can't be asked: a guest, already asked, or oneself. */
  onAsk?: () => void;
  onForget: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View className="flex-row flex-wrap items-center gap-2">
      {asked ? (
        <View className="min-h-9 flex-row items-center gap-1.5 pr-1">
          <Icon name="check" size={14} color={colors.success} strokeWidth={3} />
          <Text className="font-body-semibold text-xs text-success">Demande envoyée</Text>
        </View>
      ) : onAsk ? (
        <Action
          label="Demander ses stats"
          icon="send"
          spoken={`Demander ses stats à ${player}`}
          disabled={asking}
          onPress={onAsk}
        />
      ) : null}
      <Action label="Je sais plus" spoken={`Je sais plus pour ${player}`} onPress={onForget} />
    </View>
  );
}

function Action({
  label,
  icon,
  spoken,
  disabled = false,
  onPress,
}: {
  label: string;
  icon?: IconName;
  spoken: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      disabled={disabled}
      onPress={onPress}
      // 36 px high, 44 px for a finger.
      hitSlop={{ top: 4, bottom: 4 }}
      style={{ transform: [{ skewX: '-8deg' }] }}
      className={`min-h-9 justify-center rounded-md border border-ink-muted bg-raised px-3 active:border-brand ${
        disabled ? 'opacity-50' : ''
      }`}
    >
      {/* The text upright in its slanted block, as in Button. */}
      <View style={{ transform: [{ skewX: '8deg' }] }} className="flex-row items-center gap-1.5">
        {icon ? <Icon name={icon} size={14} color={colors.ink} strokeWidth={2.5} /> : null}
        <Text className="font-display-bold text-sm uppercase tracking-wider text-ink">{label}</Text>
      </View>
    </Pressable>
  );
}
