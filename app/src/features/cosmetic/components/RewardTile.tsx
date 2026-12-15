import { Lock } from 'lucide-react-native';
import { Animated, Pressable, Text, View } from 'react-native';

import { CardSample } from '@/features/rating';
import { useTheme } from '@/shared/theme';
import { Icon, usePressScale } from '@/shared/ui';

import {
  isWorn,
  rewardProgress,
  wearing,
  type CardReward,
  type MyCardLook,
} from '../model/cardRewards';

/**
 * A reward to put on my card (#300): my card in miniature wearing it, its name, and a tick when it
 * is the one I chose. Locked, it is dimmed with a padlock and says what it takes.
 */
export function RewardTile({
  reward,
  look,
  onPick,
}: {
  reward: CardReward;
  look: MyCardLook;
  onPick: (reward: CardReward) => void;
}) {
  const { colors } = useTheme();
  const press = usePressScale(0.96);
  const worn = isWorn(look, reward);
  const progress = rewardProgress(reward);
  const state = reward.unlocked
    ? reward.isNew
      ? ', nouveau'
      : ''
    : `, verrouillé, ${reward.goal}`;
  return (
    <Animated.View style={[press.style, { width: 136 }]}>
      <Pressable
        {...press.handlers}
        accessibilityRole="radio"
        accessibilityLabel={`${reward.title}${state}${progress ? `, ${progress}` : ''}`}
        accessibilityState={{ checked: worn, disabled: !reward.unlocked }}
        disabled={!reward.unlocked}
        onPress={() => onPick(reward)}
        className={`min-h-[250px] items-center gap-2 rounded-2xl border-2 px-2 pb-3 pt-4 ${
          worn
            ? 'border-brand bg-raised'
            : reward.unlocked
              ? 'border-line bg-surface active:border-brand'
              : 'border-dashed border-line bg-surface'
        }`}
      >
        <View className={reward.unlocked ? '' : 'opacity-40'}>
          <CardSample look={wearing(look, reward)} />
        </View>
        <View className="max-w-full flex-row items-center gap-1.5">
          {reward.unlocked ? null : <Lock size={14} color={colors['ink-muted']} />}
          {worn ? <Icon name="check" size={15} color={colors.brand} strokeWidth={3} /> : null}
          <Text
            numberOfLines={2}
            className={`flex-shrink text-center font-display-bold text-base uppercase tracking-wide ${
              worn ? 'text-brand' : reward.unlocked ? 'text-ink' : 'text-ink-muted'
            }`}
          >
            {reward.title}
          </Text>
        </View>
        {reward.unlocked ? null : (
          <Text className="text-center font-body text-xs leading-4 text-ink-muted">
            {/* The quotation marks stay with the badge's name. */}
            {reward.goal.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}
          </Text>
        )}
        {progress ? (
          <Text className="font-display-bold text-sm text-ink-muted">{progress}</Text>
        ) : null}
        {reward.isNew ? (
          <Text className="absolute right-2 top-2 rounded-full bg-danger px-2 font-body-bold text-[10px] uppercase leading-5 tracking-wider text-canvas">
            Nouveau
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
