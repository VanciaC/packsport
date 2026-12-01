import { Text, View } from 'react-native';

import { positionLabel, useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { ChoiceChips, Notice, Segmented } from '@/shared/ui';

import { useChangePosition, useChangeStrongFoot } from '../api/usePlayingProfile';
import { STRONG_FEET, type StrongFoot } from '../model/strongFoot';

/**
 * "Sur le terrain" of "Mon profil" (US-03, #20): the favourite position, shown on the card,
 * and the strong foot. Each tap is saved at once, without a save button; while it is on its
 * way the new choice already shows (the mutation's `variables`), and the saved one comes back
 * if the API refuses it.
 */
export function PlayingProfile({
  strongFoot,
  positions,
}: {
  strongFoot: StrongFoot | null;
  /** Sport code to position code, from GET /api/me. */
  positions: Record<string, string>;
}) {
  const sport = useSport(DEFAULT_SPORT);
  const changeFoot = useChangeStrongFoot();
  const changePosition = useChangePosition(DEFAULT_SPORT);

  // The generated types leave every field optional: keep the positions that have a code.
  const options = (sport.data?.positions ?? []).flatMap(({ code, name }) =>
    code ? [{ value: code, label: positionLabel(code, name) }] : [],
  );
  const position = changePosition.isPending
    ? changePosition.variables
    : (positions[DEFAULT_SPORT] ?? null);
  const foot = changeFoot.isPending ? changeFoot.variables : strongFoot;
  const error = changeFoot.data ?? changePosition.data;

  return (
    <View className="w-full gap-4">
      <Text className="font-display-bold text-xl uppercase text-ink">Sur le terrain</Text>
      <View className="gap-2">
        <Text className="font-body-semibold text-sm text-ink-muted">Poste préféré</Text>
        <ChoiceChips
          label="Poste préféré"
          options={options}
          value={position}
          onChange={(code) => changePosition.mutate(code)}
        />
      </View>
      <View className="gap-2">
        <Text className="font-body-semibold text-sm text-ink-muted">Pied fort</Text>
        {/* Segmented needs a value: nothing shows selected while the player has none. */}
        <Segmented
          label="Pied fort"
          options={STRONG_FEET}
          value={foot ?? ('' as StrongFoot)}
          onChange={(value) => changeFoot.mutate(value)}
        />
      </View>
      {error ? <Notice tone="error" message={error} /> : null}
    </View>
  );
}
