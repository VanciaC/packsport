import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { MyAvatarLink, useMe } from '@/features/account';
import { useTheme } from '@/shared/theme';
import {
  Button,
  EqualGrid,
  Icon,
  Notice,
  PageHeader,
  Screen,
  ScrollAnchor,
  Title,
  useWideLayout,
} from '@/shared/ui';

import { useMatchDraft, useWriteMatchDraft } from '../api/useMatchDraft';
import { useMyMatches } from '../api/useMyMatches';
import { draftSummary } from '../model/draft';
import {
  filterCounts,
  filterMatches,
  groupByMonth,
  type HistoryFilter,
  type MonthGroup,
} from '../model/matchHistory';
import { ChallengesPanel } from '../components/ChallengesPanel';
import { MatchCard } from '../components/MatchCard';
import { MatchInvitations } from '../components/MatchInvitations';
import { OpponentRequests } from '../components/OpponentRequests';

/**
 * "Mes matchs" (US-13, #32): the matches the player played in or created, latest first, as
 * scoreboards; "Enregistrer un match" to record one, "Défier une équipe" to set up one to come
 * (US-53), with the challenges of the player's teams. On a wide window, two cards per row, in the
 * page's two columns.
 */
export function MatchesScreen() {
  const { colors } = useTheme();
  const matches = useMyMatches();
  const wide = useWideLayout();
  const list = matches.data ?? [];
  const me = useMe();
  const draft = useMatchDraft(me.data?.playerId);
  const write = useWriteMatchDraft(me.data?.playerId);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  // The months whose state differs from the default (the latest open, the others folded).
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());
  const months = groupByMonth(filterMatches(list, filter));
  const toggle = (key: string) =>
    setToggled((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Screen insideTabs>
      <PageHeader action={<MyAvatarLink />}>
        <Title subtitle="Tes matchs joués ou créés, du plus récent au plus ancien">
          Mes matchs
        </Title>
      </PageHeader>
      {draft.data ? (
        // A match being entered (#153): resumed where the player left it, or thrown away.
        <View className="gap-3 rounded-2xl border-2 border-dashed border-brand bg-raised p-4">
          <View className="gap-0.5">
            <Text className="font-display-bold text-lg uppercase text-brand">
              Brouillon de match
            </Text>
            <Text className="font-body text-sm text-ink-muted">{draftSummary(draft.data)}</Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            <Button label="Reprendre" size="sm" onPress={() => router.push('/new-match')} />
            <Button
              label="Supprimer"
              variant="danger"
              size="sm"
              onPress={() => write.mutate(null)}
            />
          </View>
        </View>
      ) : (
        <View className={wide ? 'flex-row gap-3 self-start' : 'gap-3'}>
          <Button label="Enregistrer un match" onPress={() => router.push('/new-match')} />
          <Button
            label="Défier une équipe"
            variant="secondary"
            onPress={() => router.push('/challenge')}
          />
        </View>
      )}
      {/* #86, #221: invitations to a match, answered here now that the home page only lists them. */}
      {/* #270: my team declared as the opponent of a match, to confirm. */}
      <ScrollAnchor id="opponent-requests">
        <OpponentRequests />
      </ScrollAnchor>
      <ScrollAnchor id="match-invitations">
        <MatchInvitations />
      </ScrollAnchor>
      <ScrollAnchor id="challenges">
        <ChallengesPanel showSent />
      </ScrollAnchor>
      {matches.isPending ? (
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement des matchs" />
      ) : matches.isError ? (
        <Notice tone="error" message="Tes matchs n’ont pas pu être chargés. Réessaie plus tard." />
      ) : list.length === 0 ? (
        <Notice
          tone="info"
          message="Aucun match pour l’instant. Crée le premier : la date, le lieu et qui a joué."
        />
      ) : (
        <View className="gap-4">
          <FilterChips counts={filterCounts(list)} value={filter} onChange={setFilter} />
          {months.length === 0 ? (
            <Text className="font-body text-sm text-ink-muted">Aucun match pour ce filtre.</Text>
          ) : null}
          {months.map((month, index) => {
            // The latest month opens by itself; with a filter on, every month does.
            const byDefault = filter !== 'all' || index === 0;
            const open = toggled.has(month.key) ? !byDefault : byDefault;
            return (
              <View key={month.key} className="gap-3">
                <MonthHeader month={month} open={open} onPress={() => toggle(month.key)} />
                {open ? (
                  // Two equal columns on a wide window: every card has the same size (#45).
                  <EqualGrid columns={wide ? 2 : 1}>
                    {month.matches.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </EqualGrid>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'pending', label: 'Sans score' },
  { value: 'win', label: 'Victoires' },
  { value: 'draw', label: 'Nuls' },
  { value: 'loss', label: 'Défaites' },
];

/**
 * The filter by result, as chips with their counts: they scroll sideways on a phone. A filter
 * with no match is left out, except "Tous".
 */
function FilterChips({
  counts,
  value,
  onChange,
}: {
  counts: Record<HistoryFilter, number>;
  value: HistoryFilter;
  onChange: (value: HistoryFilter) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Filtrer les matchs"
        className="flex-row gap-2 py-0.5"
      >
        {FILTERS.filter((option) => option.value === 'all' || counts[option.value] > 0).map(
          (option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${option.label}, ${counts[option.value]}`}
                onPress={() => onChange(option.value)}
                className={`min-h-10 flex-row items-center gap-2 rounded-full border-2 px-4 ${
                  selected ? 'border-brand bg-brand' : 'border-line bg-surface active:border-brand'
                }`}
              >
                <Text
                  className={`font-body-semibold text-sm ${selected ? 'text-on-brand' : 'text-ink'}`}
                >
                  {option.label}
                </Text>
                <Text
                  className={`font-display-bold text-sm ${selected ? 'text-on-brand' : 'text-ink-muted'}`}
                >
                  {counts[option.value]}
                </Text>
              </Pressable>
            );
          },
        )}
      </View>
    </ScrollView>
  );
}

/**
 * A month's title, which folds or opens its matches: the month in big letters, how many matches,
 * and the record of the month as small coloured blocks ("2 V", "1 N", "1 D").
 */
function MonthHeader({
  month,
  open,
  onPress,
}: {
  month: MonthGroup<unknown>;
  open: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const count = month.matches.length;
  const { win, draw, loss } = month.record;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${month.label}, ${count} match${count > 1 ? 's' : ''}, ${win} victoire${win > 1 ? 's' : ''}, ${draw} nul${draw > 1 ? 's' : ''}, ${loss} défaite${loss > 1 ? 's' : ''}`}
      onPress={onPress}
      className="flex-row items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:border-brand"
    >
      <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
        <Icon name="chevron-right" size={20} color={colors.brand} strokeWidth={2.6} />
      </View>
      <View className="min-w-0 flex-1 flex-row flex-wrap items-baseline gap-x-3">
        <Text className="font-display text-2xl uppercase leading-7 text-ink">{month.label}</Text>
        <Text className="font-body text-sm text-ink-muted">
          {count} match{count > 1 ? 's' : ''}
        </Text>
      </View>
      <View className="flex-row gap-1">
        <RecordPill value={win} letter="V" tone="bg-success-soft text-success" />
        <RecordPill value={draw} letter="N" tone="bg-raised text-ink-muted" />
        <RecordPill value={loss} letter="D" tone="bg-danger-soft text-danger" />
      </View>
    </Pressable>
  );
}

function RecordPill({ value, letter, tone }: { value: number; letter: string; tone: string }) {
  if (value === 0) return null;
  return (
    <Text className={`rounded-md px-2 py-0.5 font-display-bold text-sm uppercase ${tone}`}>
      {value} {letter}
    </Text>
  );
}
