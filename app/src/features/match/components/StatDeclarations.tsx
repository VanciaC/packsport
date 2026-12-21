import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { Button, Icon, Notice, Panel } from '@/shared/ui';

import { useAnswerDeclaration, useDeclareStats, useSeeStatCorrection } from '../api/useMatchSheet';
import { declarationText } from '../model/declarations';
import { statIcon, statLabel } from '../model/matchSheet';
import { answerLabel, answerMax, answerStats, type Answer } from '../model/playerSheet';

type StatCode = { code: string; name?: string };
type Stats = Record<string, number | null>;

/** The shortcuts under the big counter: most players score 0 to 3 in a match. */
const QUICK = [0, 1, 2, 3];

/**
 * #373, "T'en as mis combien ?": a player of the match who does not manage their side gives their
 * own goals and assists, each with a large − / + counter, shortcuts 0-3 and "Je sais plus",
 * capped live at their side's score (goals + assists ≤ score). The manager of the side validates
 * or corrects them; rating never waits for them.
 */
export function MyStatsAnswer({
  matchId,
  statCodes,
  scored,
  askedBy,
  accepted,
  declared,
  corrected,
}: {
  matchId: string;
  statCodes: readonly StatCode[];
  /** The goals of the player's side: no player has more goals, nor goals plus assists. */
  scored: number;
  /** Who asked for them ("Demander ses stats"); undefined when nobody did. */
  askedBy?: string;
  /** The stats that count, entered or accepted by the manager; undefined for none. */
  accepted?: Stats;
  /** What the player declared and waits for an answer; undefined for nothing. */
  declared?: Stats;
  /** The manager entered other stats than the declared ones, not seen yet. */
  corrected: boolean;
}) {
  const declare = useDeclareStats(matchId);
  const seen = useSeeStatCorrection(matchId);
  const start = declared ?? accepted;
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(
      statCodes.map(({ code }) => {
        const value = start?.[code];
        return [code, value === undefined ? null : value === null ? 'unknown' : value];
      }),
    ),
  );
  // Shown once is seen: the home page and "Mes matchs" stop saying it.
  const { mutate: markSeen } = seen;
  useEffect(() => {
    if (corrected) markSeen();
  }, [corrected, markSeen]);

  const to = askedBy ?? 'ton équipe';
  const sent = answerStats(answers);
  const untouched = Object.values(answers).every((value) => value === null);
  const unchanged = JSON.stringify(sent) === JSON.stringify(start ?? {});
  const other = (code: string) =>
    answers[statCodes.find((stat) => stat.code !== code)?.code ?? ''] ?? null;
  const set = (code: string, value: Answer) =>
    setAnswers((current) => ({ ...current, [code]: value }));
  const status = declared
    ? `Envoyé : ${declarationText(declared)}. En attente de la réponse de ${to}.`
    : accepted
      ? `Tes stats comptent : ${declarationText(accepted)}.`
      : 'Pas sûr ? Mets ton estimation, ton équipe pourra ajuster.';

  return (
    <Panel
      dense
      title="T’en as mis combien ?"
      hint={askedBy ? `${askedBy} te demande tes stats.` : status}
    >
      {corrected && accepted ? (
        <Notice
          tone="info"
          message={`Ton équipe a corrigé tes stats : ${declarationText(accepted)}.`}
        />
      ) : null}
      {askedBy ? <Text className="font-body text-sm text-ink-muted">{status}</Text> : null}
      <View className="gap-3">
        {statCodes.map(({ code, name }) => (
          <BigCounter
            key={code}
            code={code}
            label={statLabel(code, name)}
            value={answers[code] ?? null}
            max={answerMax(scored, other(code))}
            onChange={(value) => set(code, value)}
          />
        ))}
      </View>
      {declare.data ? <Notice tone="error" message={declare.data} /> : null}
      <Button
        label={answerLabel(answers, to)}
        loading={declare.isPending}
        disabled={untouched || unchanged}
        onPress={() => void declare.mutateAsync(sent).catch(() => null)}
      />
      <Text className="text-center font-body text-xs text-ink-muted">
        Ta note du match n’attend pas tes stats.
      </Text>
    </Panel>
  );
}

/**
 * One stat on "T'en as mis combien ?": its icon and name, the most left, a large − / + around the
 * number (the same width from 0 to 30, so the screen never grows), the shortcuts 0-3 and "Je sais
 * plus", which shows "?".
 */
function BigCounter({
  code,
  label,
  value,
  max,
  onChange,
}: {
  code: string;
  label: string;
  value: Answer;
  max: number;
  onChange: (value: Answer) => void;
}) {
  const { colors } = useTheme();
  const icon = statIcon(code);
  const number = typeof value === 'number' ? value : null;
  const unknown = value === 'unknown';
  return (
    <View className="gap-3 rounded-2xl bg-raised px-4 pb-4 pt-3">
      <View className="flex-row items-center gap-2.5">
        {icon ? (
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-canvas">
            <Icon name={icon} size={22} color={colors.brand} />
          </View>
        ) : null}
        <Text className="flex-1 font-body-bold text-base text-ink">{label}</Text>
        <Text className="font-body-semibold text-xs text-ink-muted">max {max}</Text>
      </View>
      <View className="flex-row items-center justify-between">
        <RoundButton
          label="−"
          accessibilityLabel={`${label} : un de moins`}
          disabled={number === null || number === 0}
          onPress={() => onChange((number ?? 0) - 1)}
        />
        <Text
          aria-live="polite"
          accessibilityLabel={`${label} : ${number ?? (unknown ? 'je sais plus' : 'pas encore choisi')}`}
          className={`h-16 w-32 text-center font-display leading-[64px] ${
            number === null ? 'text-5xl text-ink-muted' : 'text-6xl text-ink'
          }`}
        >
          {number ?? (unknown ? '?' : '–')}
        </Text>
        <RoundButton
          label="+"
          accessibilityLabel={`${label} : un de plus`}
          primary
          disabled={number === null ? max === 0 : number >= max}
          onPress={() => onChange(number === null ? 1 : number + 1)}
        />
      </View>
      <View className="flex-row gap-1.5">
        {QUICK.map((quick) => (
          <Pressable
            key={quick}
            accessibilityRole="button"
            accessibilityLabel={`${label} : ${quick}`}
            aria-pressed={number === quick}
            disabled={quick > max}
            onPress={() => onChange(quick)}
            className={`h-10 w-11 items-center justify-center rounded-xl ${
              number === quick ? 'bg-brand' : 'bg-canvas'
            } ${quick > max ? 'opacity-30' : 'active:opacity-70'}`}
          >
            <Text
              className={`font-display text-xl ${number === quick ? 'text-on-brand' : 'text-ink'}`}
            >
              {quick}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          aria-pressed={unknown}
          onPress={() => onChange(unknown ? null : 'unknown')}
          className={`h-10 flex-1 items-center justify-center rounded-xl border border-dashed ${
            unknown ? 'border-ink-muted bg-canvas' : 'border-line'
          } active:opacity-70`}
        >
          <Text className={`font-body-bold text-sm ${unknown ? 'text-ink' : 'text-ink-muted'}`}>
            Je sais plus
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

/** A large round − or + (52 px), the brand one for the step forward. */
function RoundButton({
  label,
  accessibilityLabel,
  primary = false,
  disabled,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  primary?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      className={`h-[52px] w-[52px] items-center justify-center rounded-full ${
        primary ? 'bg-brand' : 'bg-canvas'
      } ${disabled ? 'opacity-30' : 'active:opacity-70'}`}
    >
      <Text className={`font-body-bold text-2xl ${primary ? 'text-on-brand' : 'text-ink'}`}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * #373, on a player's row of the sheet: what they answered, to validate ("Valider": it counts) or
 * correct ("Corriger": the counters take it, cut down to what is left, to save). "Valider" waits
 * while the answer gives more than is left of the side's goals.
 */
export function DeclaredAnswer({
  matchId,
  playerId,
  name,
  declared,
  overText,
  onCorrect,
}: {
  matchId: string;
  playerId: string;
  name: string;
  declared: Stats;
  /** Why it can't be validated as is; null when it fits. */
  overText: string | null;
  onCorrect: () => void;
}) {
  const answer = useAnswerDeclaration(matchId);
  return (
    <View
      className={`gap-2 rounded-xl border-2 bg-surface p-2.5 ${
        overText ? 'border-danger' : 'border-brand'
      }`}
    >
      <Text className="font-body-semibold text-sm text-ink">« {declarationText(declared)} »</Text>
      {overText ? <Text className="font-body-bold text-xs text-danger">{overText}</Text> : null}
      {answer.data ? <Notice tone="error" message={answer.data} /> : null}
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button
            label="Valider"
            icon="check"
            size="sm"
            accessibilityLabel={`Valider les stats de ${name}`}
            loading={answer.isPending}
            disabled={overText !== null}
            onPress={() => void answer.mutateAsync({ playerId, accept: true }).catch(() => null)}
          />
        </View>
        <View className="flex-1">
          <Button
            label="Corriger"
            variant="secondary"
            size="sm"
            accessibilityLabel={`Corriger les stats de ${name}`}
            onPress={onCorrect}
          />
        </View>
      </View>
    </View>
  );
}
