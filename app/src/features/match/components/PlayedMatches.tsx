import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import {
  Collapse,
  EqualGrid,
  FilterSelect,
  Icon,
  Notice,
  SectionSlide,
  SectionStage,
  Segmented,
  useScreenScroll,
  useWideLayout,
} from '@/shared/ui';

import type { MyMatch } from '../api/useMyMatches';
import {
  filterDirection,
  filterMatches,
  filterOptions,
  groupByMonth,
  type HistoryFilter,
  type MonthGroup,
} from '../model/matchHistory';
import { ALL_SCOPE, inScope, placeOptions, teamOptions, type Scope } from '../model/historyScope';
import { MatchCard } from './MatchCard';

/**
 * The history of "Mes matchs": the matches already played (`matches`, latest first) by month,
 * each month folding, under a filter by result. #193: and by team and by place, each offered
 * only when the matches have two or more, as a list with a search (a player may have hundreds of
 * places); the three combine, and one button clears them. On a wide window, two cards per row.
 */
export function PlayedMatches({ matches }: { matches: readonly MyMatch[] }) {
  const { colors } = useTheme();
  const wide = useWideLayout();
  const screen = useScreenScroll();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [scope, setScope] = useState<Scope>(ALL_SCOPE);
  const teams = teamOptions(matches);
  const places = placeOptions(matches);
  // The results counted, and the months shown, within the team and the place chosen.
  const scoped = matches.filter((match) => inScope(match, scope));
  // Which way the list slides in: from the side of the filter chosen.
  const [direction, setDirection] = useState<1 | -1>(1);
  const choose = (next: HistoryFilter) => {
    setDirection(filterDirection(filter, next));
    setFilter(next);
  };
  // The months whose state differs from the default (the latest open, the others folded), under
  // each filter: the default is not the same, so a month opened in "Tous" must not fold elsewhere.
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());
  const shown = filterMatches(scoped, filter);
  const months = groupByMonth(shown);
  // One key for the three filters: the list slides in and the months fold again for each.
  const view = `${scope.team}|${scope.place}|${filter}`;
  const filtered =
    filter !== 'all' || scope.team !== ALL_SCOPE.team || scope.place !== ALL_SCOPE.place;
  const narrow = (next: Partial<Scope>) => {
    // The page stays put while the list changes, as `Segmented` does.
    screen?.keepSteady();
    setDirection(1);
    setScope((previous) => ({ ...previous, ...next }));
  };
  const clear = () => {
    screen?.keepSteady();
    setDirection(-1);
    setFilter('all');
    setScope(ALL_SCOPE);
  };
  const toggle = (key: string) =>
    setToggled((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  if (matches.length === 0) {
    return (
      <Notice
        tone="info"
        message="Aucun match joué pour l’instant. Ajoute le premier avec « Ajouter un match joué » : la date, le lieu et qui a joué."
      />
    );
  }
  return (
    // The page keeps its height while a shorter list comes in, then scrolls up smoothly to the
    // filters at most: it never snaps to the top.
    <SectionStage
      section={view}
      gap={16}
      header={
        <View className="gap-3">
          {/* The results and the two lists on one line on a wide window, the lists under on a phone. */}
          <View className={wide ? 'flex-row items-center gap-3' : 'gap-3'}>
            <View className={wide ? 'min-w-0 flex-1' : ''}>
              <Segmented
                label="Filtrer les matchs"
                value={filter}
                onChange={choose}
                fit="content"
                options={filterOptions(scoped)}
              />
            </View>
            {teams.length > 0 || places.length > 0 ? (
              <View className="flex-row gap-3">
                {teams.length > 0 ? (
                  <View className={wide ? 'w-56' : 'min-w-0 flex-1'}>
                    <FilterSelect
                      label="Équipe"
                      icon="team"
                      options={teams}
                      value={scope.team}
                      allValue={ALL_SCOPE.team}
                      searchPlaceholder="Chercher une équipe"
                      onChange={(team) => narrow({ team })}
                    />
                  </View>
                ) : null}
                {places.length > 0 ? (
                  <View className={wide ? 'w-56' : 'min-w-0 flex-1'}>
                    <FilterSelect
                      label="Lieu"
                      icon="pin"
                      options={places}
                      value={scope.place}
                      allValue={ALL_SCOPE.place}
                      searchPlaceholder="Chercher un lieu"
                      onChange={(place) => narrow({ place })}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
          {filtered ? (
            <View className="flex-row items-center justify-between gap-3">
              <Text accessibilityLiveRegion="polite" className="font-body text-sm text-ink-muted">
                {shown.length} match{shown.length > 1 ? 's' : ''} sur {matches.length}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={clear}
                hitSlop={8}
                className="min-h-9 flex-row items-center gap-1.5 rounded-full px-3 active:bg-raised"
              >
                <Icon name="close" size={14} color={colors.brand} strokeWidth={2.6} />
                <Text className="font-body-semibold text-sm text-brand">Effacer les filtres</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      }
    >
      <SectionSlide key={view} direction={direction}>
        <View className="gap-4">
          {months.length === 0 ? (
            <Text className="font-body text-sm text-ink-muted">Aucun match pour ce filtre.</Text>
          ) : null}
          {months.map((month, index) => {
            // The latest month opens by itself; with a filter on, every month does.
            const byDefault = filtered || index === 0;
            const key = `${view}:${month.key}`;
            const open = toggled.has(key) ? !byDefault : byDefault;
            return (
              <View key={month.key}>
                <MonthHeader month={month} open={open} onPress={() => toggle(key)} />
                <Collapse open={open}>
                  {/* Two equal columns on a wide window: every card has the same size (#45). */}
                  <View className="pt-3">
                    <EqualGrid columns={wide ? 2 : 1}>
                      {month.matches.map((match) => (
                        <MatchCard key={match.id} match={match} />
                      ))}
                    </EqualGrid>
                  </View>
                </Collapse>
              </View>
            );
          })}
        </View>
      </SectionSlide>
    </SectionStage>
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
      aria-expanded={open}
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
