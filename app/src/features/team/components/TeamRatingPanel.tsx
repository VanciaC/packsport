import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Notice, Panel, sheetState, Slider, useWideLayout } from '@/shared/ui';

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
  const wide = useWideLayout();
  const data = ratings.data;
  if (!data || !data.closesAt) return null;
  const categories = data.categories ?? [];
  const sides = sidesInOrder(data.sides ?? [], data.mySide);

  return (
    <Panel
      title="Note d’équipe"
      hint={
        data.canRate
          ? `Le jeu collectif : ton équipe d’abord, l’adversaire si tu veux. La note de l’équipe (médiane) s’affiche dès ${MIN_TEAM_RATERS} votants.`
          : `Le jeu collectif de chaque équipe : la médiane des votes, affichée dès ${MIN_TEAM_RATERS} votants.`
      }
    >
      {/* Side by side on a wide window: both teams in one screen, no scrolling. */}
      <View className={wide ? 'flex-row items-start gap-4' : 'gap-4'}>
        {sides.map((side) => (
          <View key={side.side} className={wide ? 'min-w-0 flex-1' : ''}>
            <SideBlock
              matchId={matchId}
              side={side}
              mine={side.side === data.mySide}
              canRate={data.canRate ?? false}
              categories={categories}
            />
          </View>
        ))}
      </View>
    </Panel>
  );
}

/**
 * One side: its name and how many voted, then one line per criterion: the name, the slider (or,
 * when not rating, a bar of the team's median), the player's own value ("Toi", live with the
 * slider, #246) and the team's median ("Équipe", RG-09). The form works like a player's sheet
 * (#245): "Valider", then locked behind "Modifier".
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
  const wide = useWideLayout();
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

  const criterionLabel = (label: string, width: string) => (
    <Text numberOfLines={1} className={`${width} font-body-semibold text-sm text-ink`}>
      {label}
    </Text>
  );
  const values = (own: number | undefined, median: number | null | undefined, known: boolean) => (
    <>
      {showMine ? (
        <Text className="w-10 text-right font-display-bold text-lg text-brand">
          {formatTeamScore(own)}
        </Text>
      ) : null}
      <Text
        className={`w-12 text-right font-display-bold text-lg ${known ? 'text-ink' : 'text-ink-muted'}`}
      >
        {formatTeamScore(median)}
      </Text>
    </>
  );
  // The slider while rating; otherwise the team's median as a bar, empty until three voted.
  const bar = (code: string, label: string, median: number | null | undefined, known: boolean) =>
    rating ? (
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
    ) : (
      <View className="h-2 overflow-hidden rounded-full bg-raised">
        <View
          className="h-2 rounded-full bg-ink-muted"
          style={{
            width: `${known && median != null ? ((median - TEAM_RATING_MIN) / (TEAM_RATING_MAX - TEAM_RATING_MIN)) * 100 : 0}%`,
          }}
        />
      </View>
    );

  return (
    <View
      className={`gap-3 rounded-2xl border-2 bg-canvas p-4 ${mine ? 'border-brand' : 'border-line'}`}
    >
      <View className="flex-row items-center gap-3">
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className={`font-display text-2xl uppercase leading-7 ${mine ? 'text-brand' : 'text-ink'}`}
          >
            {name}
          </Text>
          <Text className="font-body text-xs text-ink-muted">
            {`${mine ? 'Ton équipe' : 'Adversaire · facultatif'} · ${ratersText(side.raterCount ?? 0).toLowerCase()}`}
          </Text>
        </View>
        {validated && !editing ? (
          <Text className="rounded-md bg-success-soft px-2 py-0.5 font-display-bold text-sm uppercase text-success">
            Notée
          </Text>
        ) : null}
      </View>

      {/* The column titles, over the values on the right of each line. */}
      <View className="flex-row justify-end gap-2">
        {showMine ? (
          <Text className="w-10 text-right font-body-bold text-[10px] uppercase tracking-widest text-brand">
            Toi
          </Text>
        ) : null}
        <Text className="w-12 text-right font-body-bold text-[10px] uppercase tracking-widest text-ink-muted">
          Équipe
        </Text>
      </View>
      <View className="gap-1">
        {categories.map((category) => {
          const code = category.code ?? '';
          const label = criterionName(code, category.name);
          const median = side.scores?.find((score) => score.code === code)?.value;
          const known = median !== null && median !== undefined;
          const own = showMine ? scores[code] : undefined;
          return (
            <View
              key={code}
              accessibilityLabel={`${label} : équipe ${
                known ? `${formatTeamScore(median)} sur 10` : 'pas encore assez de votes'
              }${own === undefined ? '' : `, toi ${formatTeamScore(own)}`}`}
              // On a phone the name and the values share a line, the slider takes the next one.
              className={wide ? 'min-h-10 flex-row items-center gap-2' : 'gap-0.5'}
            >
              {wide ? (
                <>
                  {criterionLabel(label, 'w-28')}
                  <View className="min-w-0 flex-1">{bar(code, label, median, known)}</View>
                  {values(own, median, known)}
                </>
              ) : (
                <>
                  <View className="flex-row items-center gap-2">
                    {criterionLabel(label, 'min-w-0 flex-1')}
                    {values(own, median, known)}
                  </View>
                  {bar(code, label, median, known)}
                </>
              )}
            </View>
          );
        })}
      </View>

      {message ? <Notice tone={message.tone} message={message.text} /> : null}
      {rating ? (
        <View className="flex-row flex-wrap gap-2">
          {locked ? (
            <Button
              label="Modifier"
              variant="secondary"
              size="sm"
              onPress={() => {
                setMessage(null);
                setEditing(true);
              }}
            />
          ) : (
            <Button
              label={mine ? 'Valider ma note d’équipe' : 'Valider'}
              size="sm"
              loading={rate.isPending}
              disabled={!canValidate}
              onPress={validate}
            />
          )}
          {/* The other side is optional: its form closes again (asked on 2026-12-03). A note
              already sent stays; closing only hides the form. */}
          {mine ? null : (
            <Button label="Refermer" variant="secondary" size="sm" onPress={() => setOpen(false)} />
          )}
        </View>
      ) : canRate ? (
        <View className="self-start">
          <Button
            label={validated ? 'Revoir ma note' : 'Noter aussi l’adversaire'}
            variant="secondary"
            size="sm"
            onPress={() => setOpen(true)}
          />
        </View>
      ) : null}
    </View>
  );
}
