import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { ThemeScope } from '@/shared/theme';
import { Button, Stepper, useErrorToast } from '@/shared/ui';

import { useAnswerScore } from '../api/useScoreContests';
import { proposalProblem, type Goals } from '../model/scoreContest';

/**
 * #297: the window where a side gives the real score, its own goals first: to contest the one
 * recorded, or to answer a proposal with another.
 */
export function ScoreProposal({
  matchId,
  kind,
  refused,
  names,
  mySide,
  onClose,
}: {
  matchId: string;
  kind: 'contest' | 'propose';
  /** The score the player does not agree with: where the counters start. */
  refused: Goals;
  names: { a: string; b: string };
  mySide: 'A' | 'B';
  onClose: () => void;
}) {
  const answer = useAnswerScore(matchId);
  const setError = useErrorToast();
  const [draft, setDraft] = useState(refused);
  const problem = proposalProblem(draft, refused, kind === 'contest');
  const order = mySide === 'A' ? (['a', 'b'] as const) : (['b', 'a'] as const);

  const send = async () => {
    const error = await answer
      .mutateAsync({ kind, ...draft })
      .catch(() => 'Pas de connexion au serveur. Réessaie.');
    setError(error);
    if (error === null) onClose();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      {/* The theme's colours again: on the web the Modal is drawn outside the app's root. */}
      <ThemeScope>
        <View className="flex-1 items-center justify-center p-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            onPress={onClose}
            className="absolute inset-0 bg-canvas/80"
          />
          <View className="w-full max-w-md gap-4 rounded-2xl border-2 border-brand bg-surface p-5">
            <View className="gap-1">
              <Text
                accessibilityRole="header"
                className="font-display-bold text-2xl uppercase text-ink"
              >
                Quel est le vrai score ?
              </Text>
              <Text className="font-body text-sm leading-5 text-ink-muted">
                {kind === 'contest'
                  ? 'Le créateur du match l’accepte ou en propose un autre. Sans accord dans les 2 jours, le match est supprimé.'
                  : 'L’autre équipe l’accepte ou en propose un autre. Le délai ne repart pas de zéro : sans accord à temps, le match est supprimé.'}
              </Text>
            </View>
            <View className="gap-2">
              {order.map((side) => (
                <View
                  key={side}
                  className="flex-row items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2"
                >
                  <Text
                    className={`min-w-0 flex-1 font-display-bold text-base uppercase leading-5 ${
                      side === order[0] ? 'text-brand' : 'text-ink'
                    }`}
                  >
                    {names[side]}
                  </Text>
                  <Stepper
                    label={`Buts de ${names[side]}`}
                    value={draft[side]}
                    onChange={(value) => setDraft((current) => ({ ...current, [side]: value }))}
                  />
                </View>
              ))}
            </View>
            {problem ? (
              <Text className="font-body-semibold text-sm text-ink-muted">{problem}</Text>
            ) : null}
            <View className="flex-row gap-2">
              <Button label="Annuler" variant="secondary" size="sm" onPress={onClose} />
              <View className="flex-1">
                <Button
                  label={kind === 'contest' ? 'Contester le score' : 'Proposer ce score'}
                  size="sm"
                  disabled={problem !== null}
                  loading={answer.isPending}
                  onPress={send}
                />
              </View>
            </View>
          </View>
        </View>
      </ThemeScope>
    </Modal>
  );
}
