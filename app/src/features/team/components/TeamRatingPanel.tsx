import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Notice, Panel, Slider } from '@/shared/ui';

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
          ? 'Comment chaque équipe a joué ensemble. La tienne d’abord, l’adversaire si tu veux.'
          : `Comment chaque équipe a joué ensemble. Visible à partir de ${MIN_TEAM_RATERS} votants.`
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

  return (
    <View className="gap-2 rounded-xl border border-line bg-canvas p-3">
      <View className="flex-row flex-wrap items-baseline justify-between gap-2">
        <Text className="font-body-bold text-base text-ink">
          {name}
          <Text className="font-body text-sm text-ink-muted">
            {mine ? ' · ton équipe' : ' · adversaire'}
          </Text>
        </Text>
        <Text className="font-body text-xs text-ink-muted">{ratersText(side.raterCount ?? 0)}</Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {(side.scores ?? []).map((score) => {
          const category = categories.find((candidate) => candidate.code === score.code);
          return (
            <View
              key={score.code}
              accessible
              accessibilityLabel={`${criterionName(score.code, category?.name)} : ${
                score.value === null || score.value === undefined
                  ? 'pas encore assez de votes'
                  : `${formatTeamScore(score.value)} sur 10`
              }`}
              className="min-w-[120px] flex-1 rounded-lg bg-surface px-3 py-2"
            >
              <Text className="font-body text-xs text-ink-muted">
                {criterionName(score.code, category?.name)}
              </Text>
              <Text
                className={`font-display-bold text-xl ${
                  score.value === null || score.value === undefined ? 'text-ink-muted' : 'text-ink'
                }`}
              >
                {formatTeamScore(score.value)}
              </Text>
            </View>
          );
        })}
      </View>
      {canRate ? (
        open ? (
          <>
            <SideForm matchId={matchId} side={side} categories={categories} />
            {/* The other side is optional: its form closes again (asked on 2026-12-03). A note
                already sent stays; closing only hides the form. */}
            {mine ? null : (
              <View className="self-start">
                <Button
                  label="Refermer"
                  variant="secondary"
                  size="sm"
                  onPress={() => setOpen(false)}
                />
              </View>
            )}
          </>
        ) : (
          <View className="self-start">
            <Button
              label={side.given ? 'Revoir ma note de l’adversaire' : 'Noter aussi l’adversaire'}
              variant="secondary"
              size="sm"
              onPress={() => setOpen(true)}
            />
          </View>
        )
      ) : null}
    </View>
  );
}

function SideForm({
  matchId,
  side,
  categories,
}: {
  matchId: string;
  side: SideRatings;
  categories: Category[];
}) {
  const rate = useRateTeam(matchId);
  const [scores, setScores] = useState<TeamScores>(() =>
    startingTeamScores(categories, side.given),
  );
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const save = async () => {
    const problem = await rate.mutateAsync({ side: side.side!, scores });
    setMessage(
      problem ? { tone: 'error', text: problem } : { tone: 'success', text: 'Note enregistrée.' },
    );
  };

  return (
    <View className="gap-3 border-t border-line pt-3">
      {categories.map((category) => {
        const code = category.code ?? '';
        const name = criterionName(code, category.name);
        return (
          <View key={code} className="gap-1">
            <View className="flex-row items-baseline justify-between gap-3">
              <Text className="font-body-semibold text-sm text-ink">{name}</Text>
              <Text className="font-display-bold text-lg text-brand">
                {formatTeamScore(scores[code])}
              </Text>
            </View>
            <Slider
              value={scores[code] ?? TEAM_RATING_MIN}
              onChange={(value) => setScores((current) => ({ ...current, [code]: value }))}
              min={TEAM_RATING_MIN}
              max={TEAM_RATING_MAX}
              step={TEAM_RATING_STEP}
              label={name}
              valueText={formatTeamScore(scores[code])}
            />
          </View>
        );
      })}
      {message ? <Notice tone={message.tone} message={message.text} /> : null}
      <View className="self-start">
        <Button
          label={side.given ? 'Modifier ma note' : 'Enregistrer ma note'}
          size="sm"
          loading={rate.isPending}
          onPress={save}
        />
      </View>
    </View>
  );
}
