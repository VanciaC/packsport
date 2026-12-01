import { Text, View } from 'react-native';

import { positionLabel, useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { ChoiceChips, Notice, Segmented, Toggle } from '@/shared/ui';

import {
  useChangeAtout,
  useChangeCardDisplay,
  useChangePosition,
  useChangeStrongFoot,
  type CardDisplay,
} from '../api/usePlayingProfile';
import { STRONG_FEET, type StrongFoot } from '../model/strongFoot';

/**
 * "Sur le terrain" of "Mon profil": the favourite position and the strong foot (US-03, #20),
 * then the atout (US-56, #102), each with a "show on my card" switch. The atouts offered are
 * those the player unlocked: for now the starter ones, one per position, open to everyone. Each tap is saved at once, without a save button;
 * while it is on its way the new choice already shows (the mutation's `variables`), and the
 * saved one comes back if the API refuses it.
 */
export function PlayingProfile({
  strongFoot,
  positions,
  atouts,
  display: saved,
}: {
  strongFoot: StrongFoot | null;
  /** Sport code to position code, from GET /api/me. */
  positions: Record<string, string>;
  /** Sport code to atout code, from GET /api/me. */
  atouts: Record<string, string>;
  display: CardDisplay;
}) {
  const sport = useSport(DEFAULT_SPORT);
  const changeFoot = useChangeStrongFoot();
  const changePosition = useChangePosition(DEFAULT_SPORT);
  const changeDisplay = useChangeCardDisplay();
  const changeAtout = useChangeAtout(DEFAULT_SPORT);

  // The generated types leave every field optional: keep the positions that have a code.
  const options = (sport.data?.positions ?? []).flatMap(({ code, name }) =>
    code ? [{ value: code, label: positionLabel(code, name) }] : [],
  );
  const position = changePosition.isPending
    ? changePosition.variables
    : (positions[DEFAULT_SPORT] ?? null);
  // Unlocked atouts only: achievements will unlock the others (#56).
  const atoutOptions = (sport.data?.atouts ?? []).flatMap(({ code, title, starter }) =>
    code && title && starter ? [{ value: code, label: title }] : [],
  );
  const atout = changeAtout.isPending ? changeAtout.variables : (atouts[DEFAULT_SPORT] ?? null);
  const foot = changeFoot.isPending ? changeFoot.variables : strongFoot;
  const display = (changeDisplay.isPending && changeDisplay.variables) || saved;
  const error = changeFoot.data ?? changePosition.data ?? changeAtout.data ?? changeDisplay.data;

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
        <Toggle
          label="Afficher mon poste sur ma carte"
          value={display.showPosition}
          onChange={(showPosition) => changeDisplay.mutate({ ...display, showPosition })}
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
        <Toggle
          label="Afficher mon pied fort sur ma carte"
          value={display.showStrongFoot}
          onChange={(showStrongFoot) => changeDisplay.mutate({ ...display, showStrongFoot })}
        />
      </View>
      <View className="gap-2">
        <Text className="font-body-semibold text-sm text-ink-muted">Mon atout</Text>
        <Text className="font-body text-xs text-ink-muted">
          Ce qui te distingue, sous ton nom sur ta carte. D’autres atouts se débloqueront avec les
          succès.
        </Text>
        <ChoiceChips
          label="Mon atout"
          options={atoutOptions}
          value={atout}
          onChange={(code) => changeAtout.mutate(code)}
        />
        <Toggle
          label="Afficher mon atout sur ma carte"
          value={display.showAtout}
          onChange={(showAtout) => changeDisplay.mutate({ ...display, showAtout })}
        />
      </View>
      {error ? <Notice tone="error" message={error} /> : null}
    </View>
  );
}
