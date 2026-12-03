import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Notice, Panel, sheetState, Slider } from '@/shared/ui';

import { useMatchTeamRatings, useRateTeam, type MatchTeamRatings } from '../api/useTeamRatings';
import {
  criterionName,
  formatTeamScore,
  MIN_TEAM_RATERS,
  ratersText,
  sidesInOrder,
  startingTeamScores,
  TEAM_RATING_MAX,
  TEAM_RATING_MIN,
  TEAM_RATING_STEP,
  type TeamScores,
} from '../model/teamRating';

type SideRatings = NonNullable<MatchTeamRatings['sides']>[number];
type Category = NonNullable<MatchTeamRatings['categories']>[number];

/**
 * "Note d'équipe" (US-55): how each side played together, rated by the players of the match on
 * the sport's collective criteria. Each criterion shows its median from three voters (RG-09),
 * never who gave what. While rating is open, a player of the match rates their side first, and
 * the other one if they wish. Nothing shows before the score.
 */
export function TeamRatingPanel({ matchId }: { matchId: string }) {
  const ratings = useMatchTeamRatings(matchId);
  const data = ratings.data;
  if (!data || !data.closesAt) return null;
  const categories = data.categories ?? [];
  const sides = sidesInOrder(data.sides ?? [], data.mySide);

  return (
    <Panel
      title="Note d’équipe"
      hint={
        data.canRate
          ? `Comment chaque équipe a joué ensemble : la tienne d’abord, l’adversaire si tu veux. La note de l’équipe est la médiane des votes, visible à partir de ${MIN_TEAM_RATERS} votants.`
          : `Comment chaque équipe a joué ensemble : la médiane des votes, visible à partir de ${MIN_TEAM_RATERS} votants.`
      }
    >
      {sides.map((side) => (
        <SideBlock
          key={side.side}
          matchId={matchId}
          side={side}
          mine={side.side === data.mySide}
          canRate={data.canRate ?? false}
          categories={categories}
        />
      ))}
    </Panel>
  );
}

/**
 * One side: its name, then one tile per criterion with the team's median ("Équipe", RG-09) and,
 * for a side the player rates, their own value ("Toi"), which follows the slider live (#246).
 * The form under it works like a player's sheet (#245): "Valider", then locked behind "Modifier".
 */
function SideBlock({
  matchId,
  side,
  mine,
  canRate,
  categories,
}: {
  matchId: string;
  side: SideRatings;
  mine: boolean;
  canRate: boolean;
  categories: Category[];
}) {
  // The other side is optional (US-55): its form opens on demand, or straight away once rated.
  const [open, setOpen] = useState(mine || Boolean(side.given));
  const name = side.name?.trim() || `Équipe ${side.side}`;
  const rate = useRateTeam(matchId);
  // What the API holds for this player, or the starting values: the baseline of a change.
  const saved = startingTeamScores(categories, side.given);
  const [scores, setScores] = useState<TeamScores>(saved);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const validated = Boolean(side.given);
  const changed = categories.some(
    (category) => scores[category.code ?? ''] !== saved[category.code ?? ''],
  );
  const { locked, canValidate } = sheetState(validated, editing, changed);
  const rating = canRate && open;
  // "Toi" while the form is open, or once a rating was given.
  const showMine = rating || validated;

  const validate = async () => {
    const problem = await rate.mutateAsync({ side: side.side!, scores });
    if (problem) {
      setMessage({ tone: 'error', text: problem });
      return;
    }
    setMessage({ tone: 'success', text: 'Note validée.' });
    setEditing(false);
  };

  return (
    <View className="gap-3 rounded-xl border border-line bg-canvas p-3">
      <View className="gap-0.5">
        <Text className="font-body-bold text-base text-ink">
          {name}
          <Text className="font-body text-sm text-ink-muted">
            {mine ? ' · ton équipe' : ' · adversaire'}
          </Text>
        </Text>
        <Text className="font-body text-xs text-ink-muted">
          {`Note de l’équipe · ${ratersText(side.raterCount ?? 0).toLowerCase()}`}
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {categories.map((category) => {
          const code = category.code ?? '';
          const label = criterionName(code, category.name);
          const median = side.scores?.find((score) => score.code === code)?.value;
          const known = median !== null && median !== undefined;
          const own = showMine ? scores[code] : undefined;
          return (
            <View
              key={code}
              accessible
              accessibilityLabel={`${label} : équipe ${
                known ? `${formatTeamScore(median)} sur 10` : 'pas encore assez de votes'
              }${own === undefined ? '' : `, toi ${formatTeamScore(own)}`}`}
              className="min-w-[120px] flex-1 gap-1 rounded-lg bg-surface px-3 py-2"
            >
              <Text className="font-body text-xs text-ink-muted">{label}</Text>
              <View className="flex-row items-end justify-between gap-2">
                <View>
                  <Text
                    className={`font-display-bold text-xl leading-6 ${known ? 'text-ink' : 'text-ink-muted'}`}
                  >
                    {formatTeamScore(median)}
                  </Text>
                  <Text className="font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
                    Équipe
                  </Text>
                </View>
                {own === undefined ? null : (
                  <View className="items-end">
                    <Text className="font-display-bold text-lg leading-6 text-brand">
                      {formatTeamScore(own)}
                    </Text>
                    <Text className="font-body-bold text-[10px] uppercase tracking-widest text-brand">
                      Toi
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
      {rating ? (
        <View className="gap-3 border-t border-line pt-3">
          {categories.map((category) => {
            const code = category.code ?? '';
            const label = criterionName(code, category.name);
            return (
              <View key={code} className="gap-1">
                <View className="flex-row items-baseline justify-between gap-3">
                  <Text className="font-body-semibold text-sm text-ink">{label}</Text>
                  <Text className="font-display-bold text-lg text-brand">
                    {formatTeamScore(scores[code])}
                  </Text>
                </View>
                <Slider
                  value={scores[code] ?? TEAM_RATING_MIN}
                  onChange={(value) => {
                    setMessage(null);
                    setScores((current) => ({ ...current, [code]: value }));
                  }}
                  min={TEAM_RATING_MIN}
                  max={TEAM_RATING_MAX}
                  step={TEAM_RATING_STEP}
                  label={label}
                  valueText={formatTeamScore(scores[code])}
                  disabled={locked}
                />
              </View>
            );
          })}
          {message ? <Notice tone={message.tone} message={message.text} /> : null}
          <View className="flex-row flex-wrap gap-2">
            {locked ? (
              <Button
                label="Modifier ma note"
                variant="secondary"
                size="sm"
                onPress={() => {
                  setMessage(null);
                  setEditing(true);
                }}
              />
            ) : (
              <Button
                label={mine ? 'Valider ma note d’équipe' : 'Valider ma note de l’adversaire'}
                size="sm"
                loading={rate.isPending}
                disabled={!canValidate}
                onPress={validate}
              />
            )}
            {/* The other side is optional: its form closes again (asked on 2026-12-03). A note
                already sent stays; closing only hides the form. */}
            {mine ? null : (
              <Button
                label="Refermer"
                variant="secondary"
                size="sm"
                onPress={() => setOpen(false)}
              />
            )}
          </View>
        </View>
      ) : canRate ? (
        <View className="self-start">
          <Button
            label={validated ? 'Revoir ma note de l’adversaire' : 'Noter aussi l’adversaire'}
            variant="secondary"
            size="sm"
            onPress={() => setOpen(true)}
          />
        </View>
      ) : null}
    </View>
  );
}
